import { memoryCache, type InterestCache } from "./interestCache.ts";
import { createResolver } from "./interests.ts";
import { SEED_TERMS } from "./seedTerms.ts";
import type { MetaConfig } from "./types.ts";

interface BrowseNode { id?: string; name: string; path?: string[] }

export interface RefreshReport {
  browseNodes: number;
  termsLooked: number;
  termsFailed: string[];
  entries: number;
}

/**
 * Rebuilds the cache from scratch: Meta's curated interest tree, plus a lookup of every seed term.
 * Works on a fresh copy and swaps it in only when it finishes, so a failed refresh never empties the cache you have.
 */
export async function refreshInterestCache(
  cfg: Pick<MetaConfig, "accessToken" | "apiVersion">,
  accountId: string,
  cache: InterestCache,
  fetchImpl: typeof fetch = fetch,
  terms: string[] = SEED_TERMS,
  onProgress: (done: number, total: number) => void = () => {},
): Promise<RefreshReport> {
  if (!cfg.accessToken) throw new Error("No Meta token (META_ACCESS_TOKEN), so there's nothing to refresh from.");
  const fresh = memoryCache();

  const u = new URL(`https://graph.facebook.com/${cfg.apiVersion}/${accountId}/targetingbrowse`);
  u.searchParams.set("limit_type", "interests");
  u.searchParams.set("include_nodes", "true");
  u.searchParams.set("access_token", cfg.accessToken);
  const res = await fetchImpl(u);
  const json = (await res.json().catch(() => ({}))) as { data?: BrowseNode[]; error?: { message?: string } };
  if (!res.ok || !json.data) throw new Error((json.error?.message ?? `HTTP ${res.status}`).split(cfg.accessToken).join("[token]"));
  const nodes = json.data.filter((n) => n.name !== "__ROOT__");
  fresh.set("browse", nodes);

  const resolve = createResolver(cfg, fetchImpl, fresh);
  const failed: string[] = [];
  let done = 0;
  for (const term of terms) {
    const r = await resolve(term);
    if (r.warnings.some((w) => w.startsWith("Couldn't look up"))) failed.push(term);
    onProgress(++done, terms.length);
  }
  if (failed.length === terms.length) throw new Error("Every lookup failed, so the old cache was kept.");

  cache.replaceAll(fresh.entries());
  cache.flush();
  return { browseNodes: nodes.length, termsLooked: terms.length - failed.length, termsFailed: failed, entries: Object.keys(fresh.entries()).length };
}

/** What's in the cache, in plain numbers. */
export function cacheStatus(cache: InterestCache) {
  const e = cache.entries();
  const times = Object.values(e).map((x) => x.at);
  return {
    entries: Object.keys(e).length,
    browseNodes: ((e["browse"]?.value as unknown[] | undefined) ?? []).length,
    oldest: times.length ? new Date(Math.min(...times)).toISOString() : null,
    newest: times.length ? new Date(Math.max(...times)).toISOString() : null,
  };
}
