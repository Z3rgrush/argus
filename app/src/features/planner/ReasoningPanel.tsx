import type { Plan } from "../../types";

/** Plain-language reasons for every choice, so a marketer can agree or push back. */
export function ReasoningPanel({ reasons }: { reasons: Plan["reasons"] }) {
  return (
    <section className="card stack" aria-label="Why ARGUS chose this">
      <h3>Why ARGUS chose this</h3>
      <dl className="reasons">
        {reasons.map((r) => (
          <div key={r.topic}><dt>{r.topic}</dt><dd>{r.text}</dd></div>
        ))}
      </dl>
    </section>
  );
}
