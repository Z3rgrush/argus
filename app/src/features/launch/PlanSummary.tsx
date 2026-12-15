import type { AdAccount, Plan } from "../../types";
import { money, PLATFORM_NAMES, shortDate } from "../../lib/format";
import { spendRange } from "../planner/planRules";

interface Props {
  plan: Plan;
  account: AdAccount | null;
  startDate: string;
}

/** A read-only look at everything that is about to go live. */
export function PlanSummary({ plan, account, startDate }: Props) {
  return (
    <div className="stack">
      <section className="card stack" aria-label="Plan summary">
        <h3>Summary</h3>
        <dl className="summary">
          <div><dt>Total budget</dt><dd>{money(plan.totalCents)}</dd></div>
          <div><dt>Spend range (±2%)</dt><dd>{money(spendRange(plan.totalCents).low)} to {money(spendRange(plan.totalCents).high)}</dd></div>
          <div><dt>Goes live</dt><dd>{shortDate(startDate)}</dd></div>
          <div><dt>Ad account</dt><dd>{account ? `${account.name} (${account.id})` : "None chosen"}</dd></div>
        </dl>
      </section>
      <section className="card stack" aria-label="Budget by platform">
        <h3>Budget by platform</h3>
        <table className="DataTable-uic">
          <thead><tr><th>Platform</th><th className="num">Budget</th><th>Why</th></tr></thead>
          <tbody>
            {plan.allocations.map((a) => (
              <tr key={a.platform}><td>{PLATFORM_NAMES[a.platform]}</td><td className="num">{money(a.budgetCents)}</td><td className="small">{a.reason}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="stack" aria-label="Ad sets and copy">
        <h3>Ad sets and copy</h3>
        {plan.adSets.map((a) => (
          <article key={a.id} className="card stack adset">
            <div className="inline"><h4>{a.name}</h4><span className="Chip-uic">{PLATFORM_NAMES[a.platform]}</span><span className="muted">{money(a.budgetCents)}</span></div>
            <p className="small muted">Audience: {a.audience}</p>
            <p><strong>{a.creative.headline}</strong></p>
            <p>{a.creative.primaryText}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
