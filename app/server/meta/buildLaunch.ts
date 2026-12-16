import { planProblems, SPEND_TOLERANCE } from "../../src/features/planner/planRules.ts";
import { PREFERENCES, creativeOptOuts } from "./preferences.ts";
import { baseAudience, parseAudience, toMetaTargeting, type ResolvedAudience } from "./audience.ts";
import type { MetaConfig, MetaLaunchRequest } from "./types.ts";

type Body = Record<string, unknown>;

export interface BuiltAd {
  adSet: { name: string; body: Body };
  creative: { name: string; body: Body };
  ad: { name: string; extra: Body };
}

export interface BuiltLaunch {
  campaign: { name: string; body: Body };
  ads: BuiltAd[];
  warnings: string[];
  skipped: string[];
}

const ACCOUNT_ID = /^act_\d+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Turns an approved plan into the exact Meta requests, without sending anything. Throws a plain-language Error if the plan can't be launched. */
export function buildLaunch(req: MetaLaunchRequest, cfg: MetaConfig, audiences: Record<string, ResolvedAudience> = {}): BuiltLaunch {
  if (!req?.plan?.allocations || !req.plan.adSets || !req.campaign) throw new Error("That launch request was incomplete.");
  const problems = [...planProblems(req.plan)];
  if (!ACCOUNT_ID.test(req.accountId)) problems.push("That is not a valid ad account ID.");
  if (cfg.allowedAccounts.length > 0 && !cfg.allowedAccounts.includes(req.accountId)) problems.push("This ad account is not allowed to launch from here.");
  const { startDate, endDate } = req.campaign;
  if (!DATE.test(startDate) || !DATE.test(endDate)) problems.push("Start and end dates must look like 2027-02-09.");
  else if (endDate <= startDate) problems.push("The end date must be after the start date.");
  if (req.plan.totalCents > cfg.maxBudgetCents) problems.push(`This launch is over the server's limit of $${(cfg.maxBudgetCents / 100).toLocaleString("en-US")}.`);
  if (req.campaign.goal === "orders" && !cfg.pixelId) problems.push("Order campaigns need a Meta pixel (META_PIXEL_ID) on the server.");
  const warnings: string[] = [];
  if (!cfg.pageId) warnings.push("No Facebook Page is set up on the server (META_PAGE_ID).");
  const { imageHash, imageUrl, videoId } = req.campaign;
  const hasImage = Boolean(imageHash || imageUrl);
  if (!hasImage && !videoId) warnings.push("No ad image or video. Meta needs one before the ads can be created.");
  else if (videoId && !hasImage) warnings.push("A video ad also needs an image, which Meta shows before the video plays. Add one in Campaign creation.");
  if (cfg.live && [imageHash, videoId].some((x) => x?.startsWith("dry_"))) problems.push("These files were added in dry-run mode and were never uploaded to Meta. Add them again.");

  if (problems.length > 0) throw new Error(problems.join(" "));

  const metaSets = req.plan.adSets.filter((a) => a.platform === "meta");
  const skipped = [...new Set(req.plan.allocations.filter((a) => a.platform !== "meta").map((a) => a.platform))]
    .map((p) => `${p} (not sent: Meta only for now)`);

  const metaBudget = req.plan.allocations.find((a) => a.platform === "meta")!.budgetCents;
  const isSales = req.campaign.goal === "orders";
  const link = cfg.linkTemplate.replace("{isbn}", encodeURIComponent(req.campaign.isbn));
  const start = `${startDate}T00:00:00${cfg.utcOffset}`;
  const end = `${endDate}T23:59:59${cfg.utcOffset}`;
  const campaignName = `${req.campaign.title} | ${req.campaign.isbn} | ${startDate}`;

  const cta = isSales ? PREFERENCES.sales.callToAction : "SHOP_NOW";
  const campaign = {
    name: campaignName,
    body: {
      name: campaignName,
      objective: isSales ? PREFERENCES.sales.objective : "OUTCOME_TRAFFIC",
      status: cfg.createStatus,
      buying_type: "AUCTION",
      special_ad_categories: [],
      ...(isSales
        // Sales: the budget sits on the campaign (Advantage+ campaign budget) and Meta shares it across the ad sets.
        // Meta doesn't allow a spend cap alongside a campaign lifetime budget; the budget itself is the limit.
        ? { bid_strategy: "LOWEST_COST_WITHOUT_CAP", lifetime_budget: metaBudget, start_time: start, stop_time: end }
        // Click-outs: each ad set has its own budget, and Meta stops spending at the approved budget +2%.
        : { is_adset_budget_sharing_enabled: false, spend_cap: Math.round(metaBudget * (1 + SPEND_TOLERANCE)) }),
    } as Body,
  };

  const ads: BuiltAd[] = metaSets.map((s) => ({
    adSet: {
      name: s.name,
      body: {
        name: s.name,
        status: cfg.createStatus,
        ...(isSales ? {} : { lifetime_budget: s.budgetCents, bid_strategy: "LOWEST_COST_WITHOUT_CAP" }),
        start_time: start,
        end_time: end,
        billing_event: "IMPRESSIONS",
        optimization_goal: isSales ? PREFERENCES.sales.optimizationGoal : "LINK_CLICKS",
        destination_type: "WEBSITE",
        ...(isSales ? { promoted_object: { pixel_id: cfg.pixelId, custom_event_type: "PURCHASE" }, attribution_spec: PREFERENCES.sales.attributionSpec } : {}),
        targeting: toMetaTargeting(audiences[s.id] ?? baseAudience(parseAudience(s.audience))),
      },
    },
    creative: {
      name: `${s.name} creative`,
      body: {
        name: `${s.name} creative`,
        url_tags: PREFERENCES.urlTags,
        degrees_of_freedom_spec: creativeOptOuts(),
        object_story_spec: {
          page_id: cfg.pageId,
          ...(videoId
            ? {
                video_data: {
                  video_id: videoId,
                  message: s.creative.primaryText,
                  title: s.creative.headline,
                  ...(imageHash ? { image_hash: imageHash } : imageUrl ? { image_url: imageUrl } : {}),
                  call_to_action: { type: cta, value: { link } },
                },
              }
            : {
                link_data: {
                  link,
                  message: s.creative.primaryText,
                  name: s.creative.headline,
                  ...(imageHash ? { image_hash: imageHash } : imageUrl ? { picture: imageUrl } : {}),
                  call_to_action: { type: cta, value: { link } },
                },
              }),
        },
      },
    },
    ad: { name: `${s.name} ad`, extra: isSales ? { tracking_specs: [{ "action.type": ["offsite_conversion"], fb_pixel: [cfg.pixelId] }] } : {} },
  }));

  return { campaign, ads, warnings, skipped };
}
