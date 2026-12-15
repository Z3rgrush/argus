import { useState } from "react";
import type { AdAccountCheck } from "../../types";

interface Props {
  imprint: string;
  /** Checks the ID with the platform. Swap for the real Meta call later. */
  verify: (id: string) => Promise<AdAccountCheck>;
  onConnected?: (id: string) => void;
}

const STEPS = [
  "In Meta Business Settings, open your imprint’s ad account and choose “Assign partner”.",
  "Share it with the Macmillan Business Manager.",
  "A Macmillan admin assigns it to the ARGUS system user.",
  "Paste the ad account ID here and check the connection.",
];

/** Connect one imprint's Meta ad account to the central Macmillan Business Manager. */
export function AdAccountConnect({ imprint, verify, onConnected }: Props) {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AdAccountCheck | null>(null);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const r = await verify(id);
      setResult(r);
      if (r.state === "connected") onConnected?.(id.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card stack" aria-label="Connect an ad account">
      <h3>Connect {imprint}’s Meta ad account</h3>
      <ol className="steps">
        {STEPS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <form className="stack" onSubmit={check}>
        <label className="field">
          <span>Meta ad account ID</span>
          <input value={id} onChange={(e) => setId(e.target.value)} placeholder="act_1234567890" autoComplete="off" />
        </label>
        <div className="actions">
          <button className="Button-uic" disabled={busy || id.trim() === ""}>{busy ? "Checking…" : "Check connection"}</button>
        </div>
      </form>
      {result && (
        <p role={result.state === "connected" ? "status" : "alert"} className={result.state === "connected" ? "tone-good" : "error"}>
          {result.message}
        </p>
      )}
    </section>
  );
}
