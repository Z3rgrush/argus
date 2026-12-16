import type { AdAccount } from "../../types";

interface Props {
  accounts: AdAccount[];
  value: string | null;
  onChange: (id: string) => void;
}

/** Choose the ad account the campaign will run in, from a pre-loaded list. */
export function AdAccountSelect({ accounts, value, onChange }: Props) {
  return (
    <section className="card stack account-select" aria-label="Ad account">
      <h3>Choose your ad account</h3>
      {accounts.length === 0 && <p className="muted">No ad accounts are available yet.</p>}
      <div className="account-list" role="radiogroup" aria-label="Ad accounts">
        {accounts.map((a) => (
          <label key={a.id} className={`account-option${value === a.id ? " account-option--selected" : ""}`}>
            <input type="radio" name="ad-account" checked={value === a.id} onChange={() => onChange(a.id)} />
            <span><strong>{a.name}</strong><small className="muted">{a.id}</small></span>
          </label>
        ))}
      </div>
    </section>
  );
}
