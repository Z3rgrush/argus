import { PlanReview } from "../features/planner/PlanReview";
import { planProblems } from "../features/planner/planRules";
import { go, useFlow } from "../flow";

export function PlannerScreen() {
  const { plan, setPlan } = useFlow();
  return (
    <>
      <h1>3. Planner</h1>
      <PlanReview plan={plan} onChange={setPlan} />
      <div className="actions"><button className="Button-uic" disabled={planProblems(plan).length > 0} onClick={() => go("launch")}>Continue to launch</button></div>
    </>
  );
}
