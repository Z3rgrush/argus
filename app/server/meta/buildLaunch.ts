import { planProblems, SPEND_TOLERANCE } from "../../src/features/planner/planRules.ts";
import { baseAudience, parseAudience, toMetaTargeting, type ResolvedAudience } from "./audience.ts";
import type { MetaConfig, MetaLaunchRequest } from "./types.ts";

type Body = Record<string, unknown>;

export interface BuiltAd {
  adSet: { name: string; body: Body };
  creative: { name: string; body: Body };
  ad: { name: string };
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
  const link = withTracking(cfg.linkTemplate.replace("{isbn}", encodeURIComponent(req.campaign.isbn)), req.campaign.isbn);
  const start = `${startDate}T00:00:00${cfg.utcOffset}`;
  const end = `${endDate}T23:59:59${cfg.utcOffset}`;
  const campaignName = `${req.campaign.title} | ${req.campaign.isbn} | ${startDate}`;

  const campaign = {
    name: campaignName,
    body: {
      name: campaignName,
      objective: isSales ? "OUTCOME_SALES" : "OUTCOME_TRAFFIC",
      status: cfg.createStatus,
      buying_type: "AUCTION",
      special_ad_categories: [],
      // Ad set budgets are set one by one, not shared across the campaign.
      is_adset_budget_sharing_enabled: false,
      // Meta stops spending at this ceiling, so spend can't run past the approved budget +2%.
      spend_cap: Math.round(metaBudget * (1 + SPEND_TOLERANCE)),
    } as Body,
  };

  for (const s of metaSets) for (const w of audiences[s.id]?.warnings ?? []) warnings.push(`${s.name}: ${w}`);

  const ads: BuiltAd[] = metaSets.map((s) => ({
    adSet: {
      name: s.name,
      body: {
        name: s.name,
        status: cfg.createStatus,
        lifetime_budget: s.budgetCents,
        start_time: start,
        end_time: end,
        billing_event: "IMPRESSIONS",
        optimization_goal: isSales ? "OFFSITE_CONVERSIONS" : "LINK_CLICKS",
        bid_strategy: "LOWEST_COST_WITHOUT_CAP",
        destination_type: "WEBSITE",
        ...(isSales ? { promoted_object: { pixel_id: cfg.pixelId, custom_event_type: "PURCHASE" } } : {}),
        targeting: toMetaTargeting(audiences[s.id] ?? baseAudience(parseAudience(s.audience))),
      },
    },
    creative: {
      name: `${s.name} creative`,
      body: {
        name: `${s.name} creative`,
        object_story_spec: {
          page_id: cfg.pageId,
          ...(videoId
            ? {
                video_data: {
                  video_id: videoId,
                  message: s.creative.primaryText,
                  title: s.creative.headline,
                  ...(imageHash ? { image_hash: imageHash } : imageUrl ? { image_url: imageUrl } : {}),
                  call_to_action: { type: "SHOP_NOW", value: { link } },
                },
              }
            : {
                link_data: {
                  link,
                  message: s.creative.primaryText,
                  name: s.creative.headline,
                  ...(imageHash ? { image_hash: imageHash } : imageUrl ? { picture: imageUrl } : {}),
                  call_to_action: { type: "SHOP_NOW", value: { link } },
                },
              }),
        },
      },
    },
    ad: { name: `${s.name} ad` },
  }));

  return { campaign, ads, warnings, skipped };
}

/** Adds tags so the click shows up in analytics as coming from Meta. */
function withTracking(url: string, isbn: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "meta");
  u.searchParams.set("utm_medium", "paid_social");
  u.searchParams.set("utm_campaign", isbn);
  return u.toString();
}
