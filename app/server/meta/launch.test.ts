// @vitest-environment node
import { SAMPLE_PLAN } from "../../src/mock/data";
import { readConfig } from "../config";
import { baseAudience, parseAudience } from "./audience";
import { buildLaunch } from "./buildLaunch";
import { graphClient, type MetaClient } from "./client";
import { launchToMeta } from "./launch";
import type { MetaConfig, MetaLaunchRequest } from "./types";

const offline = async (a: string) => baseAudience(parseAudience(a));
const cfg: MetaConfig = { ...readConfig({ META_UTC_OFFSET: "-08:00" }), pageId: "123", accessToken: "SECRET", live: true };
const req: MetaLaunchRequest = {
  accountId: "act_0000000001",
  campaign: { isbn: "9781250000014", title: "The Last Lighthouse Keeper", goal: "clickouts", startDate: "2027-02-09", endDate: "2027-03-09", imageUrl: "https://example.com/cover.jpg" },
  plan: { totalCents: SAMPLE_PLAN.totalCents, allocations: SAMPLE_PLAN.allocations, adSets: SAMPLE_PLAN.adSets },
};

function fakeClient() {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  const client: MetaClient = { async post(path, body) { calls.push({ path, body }); return { id: `id${calls.length}` }; } };
  return { client, calls };
}

describe("buildLaunch", () => {
  it("builds a paused campaign with a spend cap of the Meta budget +2%, and one ad per Meta ad set", () => {
    const b = buildLaunch(req, cfg);
    expect(b.campaign.body).toMatchObject({ objective: "OUTCOME_TRAFFIC", status: "PAUSED", spend_cap: 714_000, is_adset_budget_sharing_enabled: false });
    expect(b.ads).toHaveLength(2);
    expect(b.ads[0].adSet.body).toMatchObject({ lifetime_budget: 400_000, optimization_goal: "LINK_CLICKS", status: "PAUSED" });
    expect(b.skipped).toEqual(["google (not sent: Meta only for now)", "tiktok (not sent: Meta only for now)"]);
  });
  it("targets the ages written in the audience, strictly", () => {
    const set = buildLaunch(req, cfg).ads[0].adSet.body.targeting as any;
    expect(set).toMatchObject({ age_min: 28, age_max: 64, targeting_automation: { advantage_audience: 0 } });
  });
  it("links to the book and tags clicks with Meta's own placeholders", () => {
    const body = buildLaunch(req, cfg).ads[0].creative.body as any;
    expect(body.object_story_spec.link_data.link).toBe("https://us.macmillan.com/books/9781250000014");
    expect(body.url_tags).toBe("utm_source=Meta&utm_medium={{placement}}&utm_campaign={{adset.id}}&utm_content={{ad.id}}");
  });
  it("only places ads on Facebook, Instagram and Threads, never Audience Network", () => {
    for (const a of buildLaunch(req, cfg).ads) {
      const t = a.adSet.body.targeting as any;
      expect(t.publisher_platforms).toEqual(["facebook", "instagram", "threads"]);
      expect(t.publisher_platforms).not.toContain("audience_network");
    }
  });
  it("turns off Meta's automatic creative changes", () => {
    const spec = (buildLaunch(req, cfg).ads[0].creative.body as any).degrees_of_freedom_spec.creative_features_spec;
    expect(Object.keys(spec).length).toBeGreaterThan(5);
    expect(Object.values(spec).every((v: any) => v.enroll_status === "OPT_OUT")).toBe(true);
    expect(spec).not.toHaveProperty("standard_enhancements");
  });
  it("uses ages 18-60 when the audience gives none", () => {
    const t = buildLaunch({ ...req, plan: { ...req.plan, adSets: [{ ...req.plan.adSets[0], audience: "book clubs" }, req.plan.adSets[1]] } }, cfg).ads[0].adSet.body.targeting as any;
    expect([t.age_min, t.age_max]).toEqual([18, 60]);
  });
  it("optimises Sales for purchase value when the server is set to", () => {
    const b = buildLaunch({ ...req, campaign: { ...req.campaign, goal: "orders" } }, { ...cfg, pixelId: "999", salesOptimization: "VALUE" });
    expect(b.ads[0].adSet.body.optimization_goal).toBe("VALUE");
  });
  it("builds a Sales campaign the way the Ads Manager preferences say", () => {
    const b = buildLaunch({ ...req, campaign: { ...req.campaign, goal: "orders" } }, { ...cfg, pixelId: "999" });
    expect(b.campaign.body).toMatchObject({ objective: "OUTCOME_SALES", status: "PAUSED", is_adset_budget_sharing_enabled: false, spend_cap: 714_000 });
    expect(b.campaign.body).not.toHaveProperty("lifetime_budget"); // budgets sit on the ad sets
    const set = b.ads[0].adSet.body;
    expect(set).toMatchObject({ lifetime_budget: 400_000, bid_strategy: "LOWEST_COST_WITHOUT_CAP", optimization_goal: "OFFSITE_CONVERSIONS", promoted_object: { pixel_id: "999", custom_event_type: "PURCHASE" }, attribution_spec: [{ event_type: "CLICK_THROUGH", window_days: 7 }, { event_type: "VIEW_THROUGH", window_days: 1 }] });
    expect((b.ads[0].creative.body as any).object_story_spec.link_data.call_to_action.type).toBe("ORDER_NOW");
    expect(b.ads[0].ad.extra).toEqual({ tracking_specs: [{ "action.type": ["offsite_conversion"], fb_pixel: ["999"] }] });
  });
  it("refuses plans that don't add up, bad accounts, bad dates and over-limit budgets", () => {
    expect(() => buildLaunch({ ...req, accountId: "nope" }, cfg)).toThrow("valid ad account");
    expect(() => buildLaunch({ ...req, campaign: { ...req.campaign, endDate: "2027-02-01" } }, cfg)).toThrow("after the start");
    expect(() => buildLaunch(req, { ...cfg, maxBudgetCents: 100 })).toThrow("limit");
    expect(() => buildLaunch(req, { ...cfg, allowedAccounts: ["act_9"] })).toThrow("not allowed");
    expect(() => buildLaunch({ ...req, plan: { ...req.plan, adSets: [{ ...req.plan.adSets[0], budgetCents: 1 }, req.plan.adSets[1]] } }, cfg)).toThrow("add up");
    expect(() => buildLaunch({ ...req, campaign: { ...req.campaign, goal: "orders" } }, cfg)).toThrow("pixel");
  });
});

describe("launchToMeta", () => {
  it("creates campaign, ad sets, creatives and ads in order, wiring up the IDs", async () => {
    const { client, calls } = fakeClient();
    const r = await launchToMeta(req, cfg, client, offline);
    expect(r.ok).toBe(true);
    expect(calls.map((c) => c.path)).toEqual(["act_0000000001/campaigns", ...Array(2).fill(["adsets", "adcreatives", "ads"].map((p) => `act_0000000001/${p}`)).flat()]);
    expect(calls[1].body.campaign_id).toBe("id1");
    expect(calls[3].body).toMatchObject({ adset_id: "id2", creative: { creative_id: "id3" }, status: "PAUSED" });
    expect(r.created).toHaveLength(7);
  });
  it("is a dry run by default: sends nothing and shows what it would send", async () => {
    const r = await launchToMeta(req, { ...cfg, live: false }, undefined, offline);
    expect(r.ok && r.mode).toBe("dry-run");
    expect(r.preview).toHaveLength(7);
  });
  it("won't go live without a Facebook Page, but a dry run still works", async () => {
    const { client, calls } = fakeClient();
    expect((await launchToMeta(req, { ...cfg, pageId: "" }, client, offline)).ok).toBe(false);
    expect(calls).toHaveLength(0);
    expect((await launchToMeta(req, { ...cfg, pageId: "", live: false }, undefined, offline)).ok).toBe(true);
  });
  it("won't go live without an ad image", async () => {
    const { client, calls } = fakeClient();
    const r = await launchToMeta({ ...req, campaign: { ...req.campaign, imageUrl: undefined } }, cfg, client, offline);
    expect(r.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });
  it("stops at the first failure and reports what already exists", async () => {
    let n = 0;
    const client: MetaClient = { async post() { if (++n === 3) throw new Error("Invalid image"); return { id: `id${n}` }; } };
    const r = await launchToMeta(req, cfg, client, offline);
    expect(r.ok).toBe(false);
    expect(r.error).toContain("Invalid image");
    expect(r.created.map((c) => c.type)).toEqual(["campaign", "adset"]);
  });
});

describe("graphClient", () => {
  it("sends the token in the body and never lets it leak into an error", async () => {
    let sent = "";
    const f = (async (_u: string, init: RequestInit) => { sent = String(init.body); return new Response(JSON.stringify({ error: { message: "bad token SECRET" } }), { status: 400 }); }) as unknown as typeof fetch;
    await expect(graphClient(cfg, f).post("act_1/campaigns", { name: "x" })).rejects.toThrow("bad token [token]");
    expect(sent).toContain("access_token=SECRET");
  });
});

describe("buildLaunch with uploaded files", () => {
  const withMedia = (c: Partial<MetaLaunchRequest["campaign"]>): MetaLaunchRequest => ({ ...req, campaign: { ...req.campaign, imageUrl: undefined, ...c } });
  it("uses the uploaded image's hash", () => {
    const b = buildLaunch(withMedia({ imageHash: "abc123", imageUrl: "https://x/y.jpg" }), cfg);
    expect((b.ads[0].creative.body as any).object_story_spec.link_data).toMatchObject({ image_hash: "abc123" });
    expect(b.warnings).toEqual([]);
  });
  it("builds a video ad with the image as its thumbnail, and warns if the thumbnail is missing", () => {
    const ok = buildLaunch(withMedia({ videoId: "55", imageHash: "abc123" }), cfg);
    expect((ok.ads[0].creative.body as any).object_story_spec.video_data).toMatchObject({ video_id: "55", image_hash: "abc123" });
    expect(buildLaunch(withMedia({ videoId: "55" }), cfg).warnings.join()).toContain("needs an image");
  });
  it("refuses files that were only added in dry-run mode", () => {
    expect(() => buildLaunch(withMedia({ imageHash: "dry_image_cover.jpg" }), cfg)).toThrow("dry-run");
  });
});
