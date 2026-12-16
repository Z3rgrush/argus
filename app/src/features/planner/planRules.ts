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
export function planProblems(plan: {
  allocations: Allocation[];
  totalCents: number;
  adSets: { name: string; platform: Allocation["platform"]; budgetCents: number; creative: { headline: string; primaryText: string } }[];
}): string[] {
  const out = splitProblems(plan.allocations, plan.totalCents);
  const usd = (cents: number) => "$" + (cents / 100).toLocaleString("en-US");
  for (const a of plan.adSets) {
    if (!a.name.trim()) out.push("Every ad set needs a name.");
    if (a.creative.headline.length > HEADLINE_MAX || a.creative.primaryText.length > PRIMARY_TEXT_MAX) out.push(`${a.name || "An ad set"} has copy that is too long.`);
  }
  for (const al of plan.allocations) {
    const sets = plan.adSets.filter((a) => a.platform === al.platform);
    if (sets.length === 0) continue;
    const sum = sets.reduce((t, a) => t + a.budgetCents, 0);
    if (sum !== al.budgetCents) out.push(`${al.platform} ad set budgets add up to ${usd(sum)}, not ${usd(al.budgetCents)}.`);
  }
  if (!plan.adSets.some((a) => a.platform === "meta")) out.push("Add at least one Meta ad set.");
  return out;
}

/** Spend may land within this share above or below the approved budget. */
export const SPEND_TOLERANCE = 0.02;
export const spendRange = (totalCents: number) => ({
  low: Math.round(totalCents * (1 - SPEND_TOLERANCE)),
  high: Math.round(totalCents * (1 + SPEND_TOLERANCE)),
});
