import { useMemo, useState } from "react";
import type { LineItem } from "../../types";
import { money, num, PLATFORM_NAMES } from "../../lib/format";

const LEVEL_LABEL = { campaign: "Campaign", adset: "Ad set", ad: "Ad" } as const;
const INDENT = { campaign: 0, adset: 1, ad: 2 } as const;

/** Campaigns with their ad sets and ads underneath, in an expandable drill-down. */
export function ReportingTable({ items, mismatchedParents = new Set<string>() }: { items: LineItem[]; mismatchedParents?: Set<string> }) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const hasKids = useMemo(() => new Set(items.filter((r) => r.parentId).map((r) => r.parentId as string)), [items]);
  const byId = useMemo(() => new Map(items.map((r) => [r.id, r])), [items]);

  const visible = items.filter((r) => {
    let p = r.parentId;
    while (p) {
      if (!open.has(p)) return false;
      p = byId.get(p)?.parentId ?? null;
    }
    return true;
  });
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="card table-wrap">
      <div className="actions">
        <button type="button" className="Button-uic Button-uic--outlined" onClick={() => setOpen(new Set(hasKids))}>Expand all</button>
        <button type="button" className="Button-uic Button-uic--outlined" onClick={() => setOpen(new Set())}>Collapse all</button>
      </div>
      <table className="DataTable-uic report">
        <thead>
          <tr><th>Line item</th><th>Status</th><th className="num">Spend</th><th className="num">Impr.</th><th className="num">Clicks</th><th className="num">Results</th><th className="num">Cost / result</th><th className="num">Freq.</th></tr>
        </thead>
        <tbody>
          {visible.map((r) => (
            <tr key={r.id} className={`lvl-${r.level}`}>
              <td>
                <div className="li-name" style={{ paddingLeft: `${INDENT[r.level] * 1.25}rem` }}>
                  {hasKids.has(r.id) ? (
                    <button type="button" className="twisty" aria-expanded={open.has(r.id)} aria-label={`${open.has(r.id) ? "Collapse" : "Expand"} ${r.name}`} onClick={() => toggle(r.id)}>{open.has(r.id) ? "▾" : "▸"}</button>
                  ) : <span className="twisty-gap" />}
                  <span>
                    {r.level === "campaign" ? <strong>{r.name}</strong> : r.name}
                    <small className="muted"> {r.level === "campaign" ? `${PLATFORM_NAMES[r.platform]} · ${r.isbn}` : LEVEL_LABEL[r.level]}</small>
                    {mismatchedParents.has(r.id) && <span className="Chip-uic Chip-uic--warn">Doesn’t add up</span>}
                  </span>
                </div>
              </td>
              <td><span className={`status status-${r.status}`}>{r.status}</span></td>
              <td className="num">{money(r.spendCents)}</td>
              <td className="num">{num(r.impressions)}</td>
              <td className="num">{num(r.clicks)}</td>
              <td className="num">{num(r.results)}</td>
              <td className="num">{r.results > 0 ? money(Math.round(r.spendCents / r.results)) : "–"}</td>
              <td className="num">{r.frequency === null ? "–" : r.frequency.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
