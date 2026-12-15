import { PlanReview } from "../features/planner/PlanReview";
import { SAMPLE_PLAN } from "../mock/data";

export function PlannerScreen() {
  return (
    <>
      <h1>4. Planner</h1>
      <PlanReview initial={SAMPLE_PLAN} />
    </>
  );
}
