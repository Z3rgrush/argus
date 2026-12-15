import type { LineItem } from "../types";

export type Cell = string | number | null;
export interface Sheet {
  name: string;
  header: string[];
  rows: Cell[][];
}

const costPer = (r: LineItem): number | null => (r.results > 0 ? Math.round(r.spendCents / r.results) / 100 : null);

/**
 * Split the report into one sheet per level (campaigns, ad sets, ads). Ad sets
 * and ads carry the names of their parents so each sheet reads on its own.
 */
export function lineItemSheets(items: LineItem[]): Sheet[] {
  const byId = new Map(items.map((r) => [r.id, r]));
  const parentName = (r: LineItem, level: LineItem["level"]): string => {
    let cur: LineItem | undefined = r;
    while (cur && cur.level !== level) cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    return cur?.name ?? "";
  };
  const numbers = (r: LineItem): Cell[] => [
    r.spendCents / 100, r.impressions, r.clicks, r.results, costPer(r), r.frequency === null ? null : Math.round(r.frequency * 100) / 100,
  ];
  const numberHeader = ["Spend ($)", "Impressions", "Clicks", "Results", "Cost per result ($)", "Frequency"];
  const at = (level: LineItem["level"]) => items.filter((r) => r.level === level);

  return [
    {
      name: "Campaigns",
      header: ["Title", "ISBN", "Campaign", "Platform", "Status", ...numberHeader],
      rows: at("campaign").map((r) => [r.campaignTitle, r.isbn, r.name, r.platform, r.status, ...numbers(r)]),
    },
    {
      name: "Ad sets",
      header: ["Title", "ISBN", "Campaign", "Ad set", "Platform", "Status", ...numberHeader],
      rows: at("adset").map((r) => [r.campaignTitle, r.isbn, parentName(r, "campaign"), r.name, r.platform, r.status, ...numbers(r)]),
    },
    {
      name: "Ads",
      header: ["Title", "ISBN", "Campaign", "Ad set", "Ad", "Platform", "Status", ...numberHeader],
      rows: at("ad").map((r) => [r.campaignTitle, r.isbn, parentName(r, "campaign"), parentName(r, "adset"), r.name, r.platform, r.status, ...numbers(r)]),
    },
  ];
}

/** Build and download an .xlsx workbook with one tab per level. The library loads only when asked. */
export async function downloadWorkbook(items: LineItem[], fileName: string): Promise<void> {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const sheets = lineItemSheets(items).map((s) => ({
    sheet: s.name,
    // Text is written as text, so a title that starts with "=" is never run as a formula.
    data: [
      s.header.map((h) => ({ value: h, fontWeight: "bold" as const })),
      ...s.rows.map((row) =>
        row.map((v) => (v === null ? null : typeof v === "number" ? { value: v, type: Number } : { value: v, type: String })),
      ),
    ],
    columns: s.header.map((h) => ({ width: Math.max(12, h.length + 2) })),
    stickyRowsCount: 1,
  }));
  await writeExcelFile(sheets as Parameters<typeof writeExcelFile>[0]).toFile(fileName);
}
