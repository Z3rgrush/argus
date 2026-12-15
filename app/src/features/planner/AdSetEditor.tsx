import { useState } from "react";
import type { AdSet } from "../../types";
import { dollarsToCents, PLATFORM_NAMES } from "../../lib/format";
import { HEADLINE_MAX, PRIMARY_TEXT_MAX } from "./planRules";

interface Props {
  adSet: AdSet;
  onChange: (next: AdSet) => void;
  onDelete: () => void;
}

const Counter = ({ n, max }: { n: number; max: number }) => <small className={n > max ? "error" : "muted"}>{n}/{max}</small>;

/** One ad set. Its name, audience, budget and ad copy are all editable, and it can be deleted. */
export function AdSetEditor({ adSet, onChange, onDelete }: Props) {
  const c = adSet.creative;
  const [budget, setBudget] = useState(String(adSet.budgetCents / 100));
  const editBudget = (text: string) => {
    setBudget(text);
    const cents = dollarsToCents(text);
    if (cents !== null) onChange({ ...adSet, budgetCents: cents });
  };
  return (
    <article className="card stack adset" aria-label={adSet.name || "New ad set"}>
      <div className="inline">
        <span className="Chip-uic">{PLATFORM_NAMES[adSet.platform]}</span>
        <button type="button" className="Button-uic Button-uic--outlined" onClick={onDelete} aria-label={`Delete ${adSet.name || "ad set"}`}>Delete</button>
      </div>
      <label className="field"><span>Ad set name</span>
        <input value={adSet.name} onChange={(e) => onChange({ ...adSet, name: e.target.value })} aria-invalid={adSet.name.trim() === ""} />
      </label>
      <label className="field"><span>Budget (USD)</span>
        <input inputMode="decimal" value={budget} onChange={(e) => editBudget(e.target.value)} aria-label={`${adSet.name || "Ad set"} budget`} />
      </label>
      <p className="muted small">Why: {adSet.reason}</p>
      <label className="field"><span>Audience</span><input value={adSet.audience} onChange={(e) => onChange({ ...adSet, audience: e.target.value })} /></label>
      <label className="field"><span>Headline <Counter n={c.headline.length} max={HEADLINE_MAX} /></span>
        <input value={c.headline} onChange={(e) => onChange({ ...adSet, creative: { ...c, headline: e.target.value } })} aria-invalid={c.headline.length > HEADLINE_MAX} />
      </label>
      <label className="field"><span>Primary text <Counter n={c.primaryText.length} max={PRIMARY_TEXT_MAX} /></span>
        <textarea rows={2} value={c.primaryText} onChange={(e) => onChange({ ...adSet, creative: { ...c, primaryText: e.target.value } })} aria-invalid={c.primaryText.length > PRIMARY_TEXT_MAX} />
      </label>
    </article>
  );
}
