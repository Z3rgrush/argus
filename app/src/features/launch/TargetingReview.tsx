import type { ResolvedAudience } from "../../../server/meta/audience";
import type { AdSet } from "../../types";

interface Props {
  adSets: AdSet[];
  /** One per ad set, in order. null while loading or if the server can't be reached. */
  audiences: ResolvedAudience[] | null;
  loading?: boolean;
}

const WHO: Record<string, string> = { "1": "Men", "2": "Women" };

/** Shows how each ad set's audience description will be targeted on Meta, so a person can check it before launching. */
export function TargetingReview({ adSets, audiences, loading = false }: Props) {
  return (
    <section className="card stack" aria-label="Meta targeting">
      <h3>How Meta will target each ad set</h3>
      {loading && <p className="muted" role="status">Looking up audiences on Meta…</p>}
      {!loading && !audiences && <p className="muted">Can’t show the targeting right now. The ARGUS server isn’t reachable.</p>}
      {audiences && adSets.map((s, i) => {
        const a = audiences[i];
        if (!a) return null;
        return (
          <div key={s.id} className="stack">
            <strong>{s.name}</strong>
            <p className="small muted">“{s.audience}”</p>
            <dl className="summary">
              <div><dt>Ages</dt><dd>{a.ageMin}–{a.ageMax}{a.ageMax === 65 ? "+" : ""}</dd></div>
              <div><dt>Who</dt><dd>{a.genders.length ? a.genders.map((g) => WHO[g]).join(", ") : "Everyone"}</dd></div>
              <div><dt>Interests</dt><dd>
                {a.interests.length === 0 ? "None" : a.interests.map((x) => (
                  <span key={x.id} className="Chip-uic" title={x.source === "related" ? "Related to what the description says" : "Matches what the description says"}>{x.name}{x.source === "related" ? " (related)" : ""}</span>
                ))}
              </dd></div>
            </dl>
            {a.notes.length > 0 && <ul className="small muted">{a.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
            {a.warnings.length > 0 && <ul className="error" role="alert">{a.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          </div>
        );
      })}
    </section>
  );
}
