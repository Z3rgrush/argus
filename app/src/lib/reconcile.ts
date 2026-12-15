import type { LineItem } from "../types";

export interface Mismatch {
  parentId: string;
  field: "spendCents" | "impressions" | "clicks" | "results";
  parent: number;
  children: number;
}

const FIELDS = ["spendCents", "impressions", "clicks", "results"] as const;

/**
 * The sheet requires that totals reconcile: ad set and ad figures add up to their campaign.
 * Returns one entry for every parent whose children do not add up (an empty list means all is well).
 */
export function findMismatches(items: LineItem[]): Mismatch[] {
  const kids = new Map<string, LineItem[]>();
  for (const r of items) if (r.parentId) kids.set(r.parentId, [...(kids.get(r.parentId) ?? []), r]);
  const out: Mismatch[] = [];
  for (const p of items) {
    const c = kids.get(p.id);
    if (!c) continue;
    for (const field of FIELDS) {
      const sum = c.reduce((a, r) => a + r[field], 0);
      if (sum !== p[field]) out.push({ parentId: p.id, field, parent: p[field], children: sum });
    }
  }
  return out;
}

export const totalsOf = (items: LineItem[]) =>
  items
    .filter((r) => r.level === "campaign")
    .reduce(
      (t, r) => ({ spend: t.spend + r.spendCents, impressions: t.impressions + r.impressions, clicks: t.clicks + r.clicks, results: t.results + r.results }),
      { spend: 0, impressions: 0, clicks: 0, results: 0 },
    );
