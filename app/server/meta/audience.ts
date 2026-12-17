import { PREFERENCES } from "./preferences.ts";

/** What we can read straight out of an audience description, without asking Meta. */
export interface ParsedAudience {
  ageMin?: number;
  ageMax?: number;
  /** Meta's codes: 1 = men, 2 = women. Empty means everyone. */
  genders: number[];
  /** Things to look up as Meta interests, e.g. "book clubs". */
  terms: string[];
}

export const DEFAULT_AGE_MIN = PREFERENCES.defaultAgeMin;
export const DEFAULT_AGE_MAX = PREFERENCES.defaultAgeMax;

const DASH = "\\s*(?:-|–|—|to|through)\\s*";
const clamp = (n: number) => Math.min(65, Math.max(13, n));

/** Pulls ages, gender and interest phrases out of free text like "Ages 28–64, interested in literary fiction and book clubs". */
export function parseAudience(text: string): ParsedAudience {
  let rest = ` ${text} `;
  let ageMin: number | undefined;
  let ageMax: number | undefined;
  const take = (re: RegExp, f: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (m) { f(m); rest = rest.replace(re, " "); }
  };

  // "18-42", "ages 28–64", "25 to 34"
  take(new RegExp(`(?:ages?\\s*)?\\b(\\d{2})${DASH}(\\d{2})\\b`, "i"), (m) => {
    const a = clamp(Number(m[1])), b = clamp(Number(m[2]));
    ageMin = Math.min(a, b); ageMax = Math.max(a, b);
  });
  if (ageMin === undefined) {
    // "35+", "35 and over", "over 35"
    take(/(?:ages?\s*)?\b(\d{2})\s*(?:\+|and\s+(?:over|up|older))|\b(?:over|above|older than)\s+(\d{2})\b/i, (m) => { ageMin = clamp(Number(m[1] ?? m[2])); });
  }
  if (ageMax === undefined && ageMin === undefined) {
    // "under 35", "up to 35"
    take(/\b(?:under|below|younger than|up to)\s+(\d{2})\b/i, (m) => { ageMax = clamp(Number(m[1])); });
  }

  const genders: number[] = [];
  take(/\b(?:women|woman|female|females|ladies)\b/i, () => genders.push(2));
  take(/\b(?:men|man|male|males)\b/i, () => { if (!genders.includes(2)) genders.push(1); });

  const terms = rest
    .replace(/\bages?\b/gi, " ")
    .replace(/\b(?:interested in|interests? in|who like|who love|who read|readers of|fans of|followers of|people who|people|adults|audiences?|targeting)\b/gi, ",")
    .split(/[,;/]|\band\b|\bor\b|\s[&+]\s/i)
    .map((s) => s.replace(/[^\w'’\- ]/g, " ").replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 2 && !/^\d+$/.test(s));
  return { ageMin, ageMax, genders, terms: [...new Set(terms)] };
}

/** An audience as Meta will receive it, with how we got there so a person can check it. */
export interface ResolvedAudience {
  ageMin: number;
  ageMax: number;
  genders: number[];
  interests: { id: string; name: string; source: "match" | "related" }[];
  /** Phrases from the description that Meta had no interest for. */
  unmatched: string[];
  /** Worth knowing, but doesn't stop a launch. */
  notes: string[];
  /** Stops a live launch until the audience wording is fixed. */
  warnings: string[];
}

/** Turns a parsed audience into a resolved one with no interests. Meta lookups add to it. */
export function baseAudience(p: ParsedAudience): ResolvedAudience {
  const notes: string[] = [];
  if (p.ageMin === undefined && p.ageMax === undefined) notes.push(`No age range in the description, so ages ${DEFAULT_AGE_MIN}–${DEFAULT_AGE_MAX} are used.`);
  return {
    ageMin: p.ageMin ?? DEFAULT_AGE_MIN,
    ageMax: p.ageMax ?? DEFAULT_AGE_MAX,
    genders: p.genders,
    interests: [],
    unmatched: [],
    notes,
    warnings: [],
  };
}

/** The `targeting` Meta wants for one ad set. Advantage audience is off so Meta can't widen the ages or interests. */
export function toMetaTargeting(a: ResolvedAudience): Record<string, unknown> {
  return {
    geo_locations: { countries: ["US"] },
    publisher_platforms: [...PREFERENCES.publisherPlatforms],
    age_min: a.ageMin,
    age_max: a.ageMax,
    ...(a.genders.length ? { genders: a.genders } : {}),
    ...(a.interests.length ? { flexible_spec: [{ interests: a.interests.map((i) => ({ id: i.id, name: i.name })) }] } : {}),
    targeting_automation: { advantage_audience: 0 },
  };
}
