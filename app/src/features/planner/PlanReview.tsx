import type { AdSet, Plan } from "../../types";
import { AdSetEditor } from "./AdSetEditor";
import { BudgetSplitEditor } from "./BudgetSplitEditor";
import { PlanOverview } from "./PlanOverview";
import { ReasoningPanel } from "./ReasoningPanel";
import { planProblems } from "./planRules";

let counter = 0;
const newAdSet = (): AdSet => ({
  id: `new-${++counter}`,
  name: "New ad set",
  platform: "meta",
  audience: "",
  budgetCents: 0,
  reason: "Added by hand.",
  creative: { headline: "", primaryText: "" },
});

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
        <AdSetEditor
          key={a.id}
          adSet={a}
          onChange={(next) => onChange({ ...plan, adSets: plan.adSets.map((x) => (x.id === a.id ? next : x)) })}
          onDelete={() => onChange({ ...plan, adSets: plan.adSets.filter((x) => x.id !== a.id) })}
        />
      ))}
      <div className="actions">
        <button type="button" className="Button-uic Button-uic--outlined" onClick={() => onChange({ ...plan, adSets: [...plan.adSets, newAdSet()] })}>Add an ad set</button>
      </div>
      {problems.length > 0 && <ul className="error" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
    </div>
  );
}
