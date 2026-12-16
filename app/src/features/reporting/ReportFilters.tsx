import type { Platform } from "../../types";
import { PLATFORM_NAMES } from "../../lib/format";

export interface Filters {
  search: string;
  platform: "all" | Platform;
  includeCompleted: boolean;
}

export const DEFAULT_FILTERS: Filters = { search: "", platform: "all", includeCompleted: false };

/** Search, platform and "include finished campaigns". */
export function ReportFilters({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  return (
    <div className="filters-bar">
      <label className="field"><span>Search</span><input value={value.search} onChange={(e) => onChange({ ...value, search: e.target.value })} placeholder="Title, ISBN or name" /></label>
      <label className="field"><span>Platform</span>
        <select value={value.platform} onChange={(e) => onChange({ ...value, platform: e.target.value as Filters["platform"] })}>
          <option value="all">All platforms</option>
          {(Object.keys(PLATFORM_NAMES) as Platform[]).map((p) => <option key={p} value={p}>{PLATFORM_NAMES[p]}</option>)}
        </select>
      </label>
      <label className="check"><input type="checkbox" checked={value.includeCompleted} onChange={(e) => onChange({ ...value, includeCompleted: e.target.checked })} /><span>Include finished campaigns</span></label>
    </div>
  );
}

/** Keep whole campaigns (with their children) that match the filters. */
export function applyFilters<T extends { id: string; parentId: string | null; level: string; campaignId: string; campaignTitle: string; isbn: string; name: string; platform: Platform; status: string }>(items: T[], f: Filters): T[] {
  const q = f.search.trim().toLowerCase();
  const keep = new Set(
    items.filter((r) => r.level === "campaign").filter((c) =>
      (f.platform === "all" || c.platform === f.platform) &&
      (f.includeCompleted || c.status !== "completed") &&
      (q === "" || c.campaignTitle.toLowerCase().includes(q) || c.isbn.includes(q) || c.name.toLowerCase().includes(q) ||
        items.some((r) => r.campaignId === c.campaignId && r.name.toLowerCase().includes(q))),
    ).map((c) => c.campaignId),
  );
  return items.filter((r) => keep.has(r.campaignId));
}
