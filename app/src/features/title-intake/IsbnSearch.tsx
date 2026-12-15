import { useEffect, useState } from "react";
import type { TitleInfo } from "../../types";
import { toIsbn13, normalizeIsbn } from "../../lib/isbn";
import { TitleCard } from "./TitleCard";

interface Props {
  /** Looks titles up. Swap for the live Macmillan feed later. */
  search: (q: string) => Promise<TitleInfo[]>;
  onSelect: (t: TitleInfo) => void;
}

/** Enter an ISBN, title or author and pick the book. ISBNs are checked as you type. */
export function IsbnSearch({ search, onSelect }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<TitleInfo[]>([]);
  const [loading, setLoading] = useState(false);

  const looksLikeIsbn = /^[\d\-\sX]+$/i.test(q.trim()) && normalizeIsbn(q).length >= 10;
  const isbnOk = looksLikeIsbn ? toIsbn13(q) !== null : null;

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    let live = true;
    setLoading(true);
    const t = setTimeout(() => {
      search(q).then((r) => { if (live) setResults(r); }).finally(() => { if (live) setLoading(false); });
    }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [q, search]);

  return (
    <div className="stack">
      <label className="field">
        <span>Search by ISBN, title or author</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing…" autoComplete="off" aria-invalid={isbnOk === false} />
        {isbnOk === false && <small className="error">That ISBN doesn’t pass the check-digit test. Check for a typo.</small>}
        {isbnOk === true && <small className="tone-good">Valid ISBN.</small>}
      </label>
      {loading && <p className="muted">Searching…</p>}
      <div className="title-list" role="list">
        {results.map((t) => (
          <div role="listitem" key={t.isbn}><TitleCard title={t} onSelect={onSelect} /></div>
        ))}
      </div>
      {!loading && q.trim().length >= 2 && results.length === 0 && <p className="muted">No matching title yet.</p>}
    </div>
  );
}
