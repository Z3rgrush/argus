import type { Allocation } from "../../types";

export const MIN_PER_PLATFORM_CENTS = 50_000;

/** Problems with a budget split. An empty list means the plan can be approved. */
export function splitProblems(allocations: Allocation[], totalCents: number): string[] {
  const out: string[] = [];
  const sum = allocations.reduce((a, x) => a + x.budgetCents, 0);
  if (sum !== totalCents) out.push(`The split adds up to ${(sum / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}, not the approved budget.`);
  for (const a of allocations) {
    if (a.budgetCents < MIN_PER_PLATFORM_CENTS) out.push(`${a.platform} needs at least $${MIN_PER_PLATFORM_CENTS / 100}.`);
  }
  if (!allocations.some((a) => a.platform === "meta")) out.push("Meta must be part of the plan.");
  return out;
}

export const HEADLINE_MAX = 40;
export const PRIMARY_TEXT_MAX = 125;

/** Everything that stops a plan from being approved. An empty list means it is ready. */
export function planProblems(plan: { allocations: Allocation[]; totalCents: number; adSets: { name: string; creative: { headline: string; primaryText: string } }[] }): string[] {
  return [
    ...splitProblems(plan.allocations, plan.totalCents),
    ...plan.adSets
      .filter((a) => a.creative.headline.length > HEADLINE_MAX || a.creative.primaryText.length > PRIMARY_TEXT_MAX)
      .map((a) => `${a.name} has copy that is too long.`),
  ];
}
