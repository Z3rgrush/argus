import { baseAudience, parseAudience, type ResolvedAudience } from "./audience.ts";
import { DAY, memoryCache, type InterestCache } from "./interestCache.ts";
import type { MetaConfig } from "./types.ts";

export type AudienceResolver = (audience: string) => Promise<ResolvedAudience>;

interface SearchHit { id: string; name: string; audience_size_lower_bound?: number; path?: string[]; valid?: boolean }

const STOP = new Set(["the", "of", "in", "and", "for", "to"]);
const stem = (w: string) => w.replace(/['’]s$/, "").replace(/s$/, "");
const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);
/** Every word of the phrase appears in the interest's name ("book clubs" fits "Oprah's Book Club"). */
const covers = (name: string, term: string) => {
  if (/\bnon[- ]/i.test(name) && !/\bnon[- ]/i.test(term)) return false; // "Non-fiction" is the opposite of "fiction"
  const n = new Set(wordsOf(name)); return wordsOf(term).every((w) => n.has(w)); };
/** At least one word is shared. */
const overlaps = (name: string, term: string) => {
  if (/\bnon[- ]/i.test(name) && !/\bnon[- ]/i.test(term)) return false;
  const n = new Set(wordsOf(name)); return wordsOf(term).some((w) => n.has(w)); };
/** Meta labels suggestions like "Mean Girls (movie)". The label isn't part of the name. */
const clean = (name: string) => name.replace(/\s*\([^)]*\)$/, "");

const PER_TERM = 3;
const RELATED_PER_TERM = 3;
const MAX_INTERESTS = 10;

/**
 * Looks up each interest phrase in Meta's targeting search, and adds a few closely related interests
 * (for "book clubs", things like Oprah's Book Club). Without a token it still reads ages and gender, but finds no interests.
 * Searching only reads from Meta. Results are remembered for 10 minutes so a preview and the launch agree.
 */
export function createResolver(cfg: Pick<MetaConfig, "accessToken" | "apiVersion">, fetchImpl: typeof fetch = fetch, interestCache: InterestCache = memoryCache()): AudienceResolver {
  const cache = new Map<string, { at: number; value: ResolvedAudience }>();

  /** Asks Meta, unless we already asked recently. Search results keep for 7 days, validity checks for 1 (retired interests matter most). */
  async function search(params: Record<string, string>): Promise<SearchHit[]> {
    const key = "search|" + JSON.stringify(Object.entries(params).sort());
    const remembered = interestCache.get<SearchHit[]>(key, params.type === "adinterestvalid" ? DAY : 7 * DAY);
    if (remembered) return remembered;
    const hits = await ask(params);
    interestCache.set(key, hits);
    return hits;
  }

  async function ask(params: Record<string, string>): Promise<SearchHit[]> {
    const u = new URL(`https://graph.facebook.com/${cfg.apiVersion}/search`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    u.searchParams.set("access_token", cfg.accessToken);
    const res = await fetchImpl(u);
    const json = (await res.json().catch(() => ({}))) as { data?: SearchHit[]; error?: { message?: string } };
    if (!res.ok || !json.data) throw new Error((json.error?.message ?? `HTTP ${res.status}`).split(cfg.accessToken).join("[token]"));
    return json.data;
  }

  /** Meta's search still returns interests it has retired, and then refuses them in an ad set. Drop those first. */
  async function onlyValid(hits: SearchHit[]): Promise<SearchHit[]> {
    if (hits.length === 0) return hits;
    const checked = await search({ type: "adinterestvalid", interest_fbid_list: JSON.stringify(hits.map((h) => h.id)) });
    const ok = new Set(checked.filter((c) => c.valid !== false).map((c) => c.id));
    return hits.filter((h) => ok.has(h.id));
  }

  return async (audience) => {
    const hit = cache.get(audience);
    if (hit && Date.now() - hit.at < 10 * 60_000) return structuredClone(hit.value);

    const parsed = parseAudience(audience);
    const out = baseAudience(parsed);
    if (parsed.terms.length > 0 && !cfg.accessToken) {
      out.notes.push("No Meta token, so interests could not be looked up.");
    } else if (parsed.terms.length > 0) {
      const seen = new Set<string>();
      const add = (h: SearchHit, source: "match" | "related") => {
        if (seen.has(h.id) || out.interests.length >= MAX_INTERESTS) return;
        seen.add(h.id);
        out.interests.push({ id: h.id, name: h.name, source });
      };
      try {
        for (const term of parsed.terms) {
          // Meta's search is picky about plurals ("book clubs" finds nothing, "book club" does), so try both.
          let matched: SearchHit[] = [];
          for (const q of [...new Set([term, wordsOf(term).join(" ")])]) {
            const hits = await search({ type: "adinterest", q, limit: "15" });
            // Only interests that really are about the phrase, biggest audience first.
            matched = (await onlyValid(hits.filter((h) => covers(h.name, term))))
              .sort((a, b) => (b.audience_size_lower_bound ?? 0) - (a.audience_size_lower_bound ?? 0)).slice(0, PER_TERM);
            if (matched.length > 0) break;
          }
          if (matched.length === 0) { out.unmatched.push(term); continue; }
          matched.forEach((h) => add({ ...h, name: clean(h.name) }, "match"));
          const related = await search({ type: "adinterestsuggestion", interest_list: JSON.stringify(matched.map((h) => clean(h.name))), limit: "15" }).catch(() => []);
          // Meta's suggestions are loose. Keep interests (not behaviours or demographics) that share a word with the phrase.
          (await onlyValid(related.filter((h) => (h.path?.[0] ?? "Interests") === "Interests" && overlaps(h.name, term))))
            .slice(0, RELATED_PER_TERM)
            .forEach((h) => add({ ...h, name: clean(h.name) }, "related"));
        }
        if (out.unmatched.length > 0) out.notes.push(`Meta has no interest for: ${out.unmatched.join(", ")}.`);
        if (out.interests.length === 0) out.warnings.push(`Meta has no interest for "${parsed.terms.join(", ")}". Describe the readers by topic instead (like "book clubs" or "literary fiction") in the Planner.`);
      } catch (e) {
        out.warnings.push(`Couldn't look up interests on Meta: ${(e as Error).message}`);
      }
    }
    if (out.warnings.length === 0) cache.set(audience, { at: Date.now(), value: structuredClone(out) });
    return out;
  };
}
