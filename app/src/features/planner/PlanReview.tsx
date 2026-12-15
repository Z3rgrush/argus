import { useState } from "react";
import type { Plan } from "../../types";
import { AdSetEditor } from "./AdSetEditor";
import { BudgetSplitEditor } from "./BudgetSplitEditor";
import { PlanApproveBar } from "./PlanApproveBar";
import { PlanOverview } from "./PlanOverview";
import { ReasoningPanel } from "./ReasoningPanel";
import { HEADLINE_MAX, PRIMARY_TEXT_MAX, splitProblems } from "./planRules";

/** The whole planning screen: overview, reasons, budget split, ad sets and sign-off. Editable until approved. */
export function PlanReview({ initial, onApproved }: { initial: Plan; onApproved?: (p: Plan) => void }) {
  const [plan, setPlan] = useState(initial);
  const [approved, setApproved] = useState(false);

  const problems = [
    ...splitProblems(plan.allocations, plan.totalCents),
    ...plan.adSets.filter((a) => a.creative.headline.length > HEADLINE_MAX || a.creative.primaryText.length > PRIMARY_TEXT_MAX).map((a) => `${a.name} has copy that is too long.`),
  ];

  return (
    <div className="stack">
      <PlanOverview plan={plan} />
      <ReasoningPanel reasons={plan.reasons} />
      <fieldset disabled={approved} className="plain stack">
        <BudgetSplitEditor allocations={plan.allocations} totalCents={plan.totalCents} onChange={(allocations) => setPlan({ ...plan, allocations })} />
        <h3>Ad sets and copy</h3>
        {plan.adSets.map((a) => (
          <AdSetEditor key={a.id} adSet={a} onChange={(next) => setPlan({ ...plan, adSets: plan.adSets.map((x) => (x.id === a.id ? next : x)) })} />
        ))}
      </fieldset>
      <PlanApproveBar problems={problems} approved={approved} onApprove={() => { setApproved(true); onApproved?.(plan); }} />
    </div>
  );
}
