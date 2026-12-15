import type { AdSet } from "../../types";
import { money, PLATFORM_NAMES } from "../../lib/format";
import { HEADLINE_MAX, PRIMARY_TEXT_MAX } from "./planRules";

interface Props {
  adSet: AdSet;
  onChange: (next: AdSet) => void;
}

const Counter = ({ n, max }: { n: number; max: number }) => <small className={n > max ? "error" : "muted"}>{n}/{max}</small>;

/** One ad set: its audience and the ad copy, editable, with the length limits shown. */
export function AdSetEditor({ adSet, onChange }: Props) {
  const c = adSet.creative;
  return (
    <article className="card stack adset" aria-label={adSet.name}>
      <div className="inline"><h4>{adSet.name}</h4><span className="Chip-uic">{PLATFORM_NAMES[adSet.platform]}</span><span className="muted">{money(adSet.budgetCents)}</span></div>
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
