import { PlanReview } from "../features/planner/PlanReview";
import { SAMPLE_PLAN } from "../mock/data";

export function PlannerScreen() {
  return (
    <>
      <h1>3. Planner</h1>
      <p className="muted">A rules-based plan with ARGUS’s reasoning for each choice. Everything is editable until someone approves. Try raising a budget so the split no longer adds up.</p>
      <PlanReview initial={SAMPLE_PLAN} />
    </>
  );
}
