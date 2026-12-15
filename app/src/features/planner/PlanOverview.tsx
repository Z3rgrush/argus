import type { Plan } from "../../types";
import { money, PLATFORM_NAMES } from "../../lib/format";

/** The platform mix at a glance: how the budget is split. */
export function PlanOverview({ plan }: { plan: Plan }) {
  return (
    <section className="card stack" aria-label="Plan overview">
      <div className="inline">
        <h3>Platform mix</h3>
        <span className="Chip-uic">{plan.source === "claude" ? "Drafted by Claude" : "Drafted by ARGUS rules"}</span>
      </div>
      <p className="muted">Total budget {money(plan.totalCents)}</p>
      <div className="mix" role="img" aria-label={plan.allocations.map((a) => `${PLATFORM_NAMES[a.platform]} ${Math.round((a.budgetCents / plan.totalCents) * 100)}%`).join(", ")}>
        {plan.allocations.map((a) => (
          <div key={a.platform} className={`mix-part mix-${a.platform}`} style={{ flexGrow: a.budgetCents }}>
            <strong>{PLATFORM_NAMES[a.platform]}</strong>
            <span>{Math.round((a.budgetCents / plan.totalCents) * 100)}%</span>
          </div>
        ))}
      </div>
    </section>
  );
}
