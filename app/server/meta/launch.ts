import { buildLaunch } from "./buildLaunch.ts";
import type { ResolvedAudience } from "./audience.ts";
import { createResolver, type AudienceResolver } from "./interests.ts";
import { dryRunClient, graphClient, type MetaClient } from "./client.ts";
import type { MetaConfig, MetaCreated, MetaLaunchRequest, MetaLaunchResult } from "./types.ts";

/**
 * Check the plan, then create the campaign, its ad sets, creatives and ads on Meta, in that order.
 * In dry-run mode nothing is sent. If a live step fails, we stop and report what already exists
 * so it can be found and removed; we never delete anything on Meta ourselves.
 */
export async function launchToMeta(req: MetaLaunchRequest, cfg: MetaConfig, client?: MetaClient, resolve: AudienceResolver = createResolver(cfg)): Promise<MetaLaunchResult> {
  let built;
  try {
    buildLaunch(req, cfg); // checks the plan before we ask Meta anything
    const audiences: Record<string, ResolvedAudience> = {};
    for (const s of req.plan.adSets) if (s.platform === "meta") audiences[s.id] = await resolve(s.audience);
    built = buildLaunch(req, cfg, audiences);
  } catch (e) {
    return { ok: false, mode: cfg.live ? "live" : "dry-run", createdAs: cfg.createStatus, created: [], warnings: [], skipped: [], error: (e as Error).message };
  }
  const { campaign, ads, warnings, skipped } = built;

  const dry = cfg.live ? null : dryRunClient();
  const api = client ?? dry ?? graphClient(cfg);
  const created: MetaCreated[] = [];
  const result = (extra: Partial<MetaLaunchResult>): MetaLaunchResult => ({
    ok: !extra.error, mode: cfg.live ? "live" : "dry-run", createdAs: cfg.createStatus, created, warnings, skipped, ...(dry ? { preview: dry.calls } : {}), ...extra,
  });

  if (cfg.live && warnings.length > 0) return result({ error: warnings.join(" ") });

  const acct = req.accountId;
  try {
    const c = await api.post(`${acct}/campaigns`, campaign.body);
    created.push({ type: "campaign", name: campaign.name, id: c.id });
    for (const a of ads) {
      const set = await api.post(`${acct}/adsets`, { ...a.adSet.body, campaign_id: c.id });
      created.push({ type: "adset", name: a.adSet.name, id: set.id });
      const cr = await api.post(`${acct}/adcreatives`, a.creative.body);
      created.push({ type: "creative", name: a.creative.name, id: cr.id });
      const ad = await api.post(`${acct}/ads`, { name: a.ad.name, adset_id: set.id, creative: { creative_id: cr.id }, status: cfg.createStatus, ...a.ad.extra });
      created.push({ type: "ad", name: a.ad.name, id: ad.id });
    }
  } catch (e) {
    return result({ error: `Stopped part-way: ${(e as Error).message}. ${created.length} item(s) were already created on Meta and are listed here.` });
  }
  return result({});
}
