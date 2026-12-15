import { PlanReview } from "../features/planner/PlanReview";
import { useFlow } from "../flow";

export function PlannerScreen() {
  const { plan, setPlan } = useFlow();
  return (
    <>
      <h1>3. Planner</h1>
      <PlanReview plan={plan} onChange={setPlan} />
    </>
  );
}
