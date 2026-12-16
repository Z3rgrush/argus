import type { Allocation } from "../../types";
import { dollarsToCents, money, PLATFORM_NAMES } from "../../lib/format";
import { splitProblems } from "./planRules";
import { useState } from "react";

interface Props {
  allocations: Allocation[];
  totalCents: number;
  onChange: (next: Allocation[]) => void;
}

/** Edit how the budget is divided between platforms. Shows live whether it adds up. */
export function BudgetSplitEditor({ allocations, totalCents, onChange }: Props) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const problems = splitProblems(allocations, totalCents);
  const sum = allocations.reduce((a, x) => a + x.budgetCents, 0);

  const edit = (platform: Allocation["platform"], text: string) => {
    setDrafts({ ...drafts, [platform]: text });
    const cents = dollarsToCents(text);
    if (cents !== null) onChange(allocations.map((a) => (a.platform === platform ? { ...a, budgetCents: cents } : a)));
  };

  return (
    <section className="card stack" aria-label="Budget split">
      <h3>Budget split</h3>
      <table className="DataTable-uic">
        <thead><tr><th>Platform</th><th className="num">Budget (USD)</th><th>Why</th></tr></thead>
        <tbody>
          {allocations.map((a) => (
            <tr key={a.platform}>
              <td>{PLATFORM_NAMES[a.platform]}</td>
              <td className="num">
                <input aria-label={`${PLATFORM_NAMES[a.platform]} budget`} inputMode="decimal" value={drafts[a.platform] ?? String(a.budgetCents / 100)} onChange={(e) => edit(a.platform, e.target.value)} />
              </td>
              <td className="small">{a.reason}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td>Total</td><td className="num"><strong>{money(sum)}</strong></td><td className="muted">Approved budget {money(totalCents)}</td></tr></tfoot>
      </table>
      {problems.length > 0 && <ul className="error" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
    </section>
  );
}
