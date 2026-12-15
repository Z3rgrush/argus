import type { LineItem } from "../../types";
import { money, num } from "../../lib/format";
import { totalsOf } from "../../lib/reconcile";

export function ReportTotals({ items }: { items: LineItem[] }) {
  const t = totalsOf(items);
  return (
    <section className="tiles" aria-label="Totals">
      <div className="tile"><small>Spend</small><strong>{money(t.spend)}</strong></div>
      <div className="tile"><small>Impressions</small><strong>{num(t.impressions)}</strong></div>
      <div className="tile"><small>Clicks</small><strong>{num(t.clicks)}</strong></div>
      <div className="tile"><small>Results</small><strong>{num(t.results)}</strong><small className="muted">click-outs or orders</small></div>
    </section>
  );
}
