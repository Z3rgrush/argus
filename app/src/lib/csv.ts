import type { LineItem } from "../types";

/**
 * Quote a CSV cell. Cells starting with = + - @ are prefixed with an apostrophe
 * so a spreadsheet never runs a title someone typed in as a formula.
 */
export function csvCell(value: string | number | null): string {
  if (value === null) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const LEVEL = { campaign: "Campaign", adset: "Ad set", ad: "Ad" } as const;

export function lineItemsCsv(rows: LineItem[]): string {
  const header = ["Title", "ISBN", "Level", "Name", "Platform", "Status", "Spend ($)", "Impressions", "Clicks", "Results", "Cost per result ($)", "Frequency"];
  const lines = rows.map((r) =>
    [
      r.campaignTitle, r.isbn, LEVEL[r.level], r.name, r.platform, r.status,
      (r.spendCents / 100).toFixed(2), r.impressions, r.clicks, r.results,
      r.results > 0 ? (r.spendCents / r.results / 100).toFixed(2) : "",
      r.frequency === null ? null : r.frequency.toFixed(2),
    ].map(csvCell).join(","),
  );
  return [header.join(","), ...lines].join("\r\n") + "\r\n";
}
