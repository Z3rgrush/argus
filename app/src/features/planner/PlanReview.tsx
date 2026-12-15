import type { Plan } from "../../types";
import { AdSetEditor } from "./AdSetEditor";
import { BudgetSplitEditor } from "./BudgetSplitEditor";
import { PlanOverview } from "./PlanOverview";
import { ReasoningPanel } from "./ReasoningPanel";
import { planProblems } from "./planRules";

/** The planning screen: overview, reasons, budget split and ad sets. Everything is editable. Approval happens on the Launch step. */
export function PlanReview({ plan, onChange }: { plan: Plan; onChange: (p: Plan) => void }) {
  const problems = planProblems(plan);
  return (
    <div className="stack">
      <PlanOverview plan={plan} />
      <ReasoningPanel reasons={plan.reasons} />
      <BudgetSplitEditor allocations={plan.allocations} totalCents={plan.totalCents} onChange={(allocations) => onChange({ ...plan, allocations })} />
      <h3>Ad sets and copy</h3>
      {plan.adSets.map((a) => (
        <AdSetEditor key={a.id} adSet={a} onChange={(next) => onChange({ ...plan, adSets: plan.adSets.map((x) => (x.id === a.id ? next : x)) })} />
      ))}
      {problems.length > 0 && <ul className="error" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
    </div>
  );
}
