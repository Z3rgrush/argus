import { baseAudience, parseAudience, type ResolvedAudience } from "./audience.ts";
import type { MetaConfig } from "./types.ts";

export type AudienceResolver = (audience: string) => Promise<ResolvedAudience>;

interface SearchHit { id: string; name: string; audience_size_lower_bound?: number }

const PER_TERM = 3;
const RELATED_PER_TERM = 3;
const MAX_INTERESTS = 10;

/**
 * Looks up each interest phrase in Meta's targeting search, and adds a few closely related interests
 * (for "book clubs", things like Oprah's Book Club). Without a token it still reads ages and gender, but finds no interests.
 * Searching only reads from Meta. Results are remembered for 10 minutes so a preview and the launch agree.
 */
export function createResolver(cfg: Pick<MetaConfig, "accessToken" | "apiVersion">, fetchImpl: typeof fetch = fetch): AudienceResolver {
  const cache = new Map<string, { at: number; value: ResolvedAudience }>();

  async function search(params: Record<string, string>): Promise<SearchHit[]> {
    const u = new URL(`https://graph.facebook.com/${cfg.apiVersion}/search`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    u.searchParams.set("access_token", cfg.accessToken);
    const res = await fetchImpl(u);
    const json = (await res.json().catch(() => ({}))) as { data?: SearchHit[]; error?: { message?: string } };
    if (!res.ok || !json.data) throw new Error((json.error?.message ?? `HTTP ${res.status}`).split(cfg.accessToken).join("[token]"));
    return json.data;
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
          const hits = await search({ type: "adinterest", q: term, limit: "10" });
          // Prefer an exact name; otherwise trust Meta's own ranking.
          const exact = hits.filter((h) => h.name.toLowerCase() === term.toLowerCase());
          const matched = [...exact, ...hits.filter((h) => !exact.includes(h))].slice(0, PER_TERM);
          if (matched.length === 0) { out.unmatched.push(term); continue; }
          matched.forEach((h) => add(h, "match"));
          const related = await search({ type: "adinterestsuggestion", interest_list: JSON.stringify(matched.map((h) => h.name)), limit: "10" }).catch(() => []);
          related.slice(0, RELATED_PER_TERM).forEach((h) => add(h, "related"));
        }
        if (out.unmatched.length > 0) out.notes.push(`Meta has no interest for: ${out.unmatched.join(", ")}.`);
        if (out.interests.length === 0) out.warnings.push(`None of "${parsed.terms.join(", ")}" matched a Meta interest. Reword the audience in the Planner.`);
      } catch (e) {
        out.warnings.push(`Couldn't look up interests on Meta: ${(e as Error).message}`);
      }
    }
    if (out.warnings.length === 0) cache.set(audience, { at: Date.now(), value: structuredClone(out) });
    return out;
  };
}
