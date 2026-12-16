import { useState } from "react";
import type { TitleInfo } from "../../types";
import { toIsbn13 } from "../../lib/isbn";

const EMPTY = { isbn: "", title: "", author: "", imprint: "", genre: "", pubDate: "" };

/** For titles the feed does not have yet: the six required fields, validated. */
export function ManualTitleForm({ onSubmit, defaultImprint = "" }: { onSubmit: (t: TitleInfo) => void; defaultImprint?: string }) {
  const [v, setV] = useState({ ...EMPTY, imprint: defaultImprint });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof EMPTY, string>>>({});
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  const submit = () => {
    const next: typeof errors = {};
    const isbn = toIsbn13(v.isbn);
    if (!isbn) next.isbn = "Enter a valid 10 or 13 digit ISBN.";
    (["title", "author", "imprint", "genre"] as const).forEach((k) => { if (!v[k].trim()) next[k] = "Required."; });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.pubDate)) next.pubDate = "Choose a publication date.";
    setErrors(next);
    if (Object.keys(next).length || !isbn) return;
    onSubmit({ isbn, title: v.title.trim(), author: v.author.trim(), imprint: v.imprint.trim(), genre: v.genre.trim(), pubDate: v.pubDate, source: "manual" });
  };

  const field = (k: keyof typeof EMPTY, label: string, type = "text") => (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={v[k]} onChange={set(k)} aria-invalid={!!errors[k]} />
      {errors[k] && <small className="error">{errors[k]}</small>}
    </label>
  );

  return (
    // Not a <form>: this sits inside the campaign form, and forms can't be nested.
    <div className="stack" role="group" aria-label="Add a title by hand" onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); submit(); } }}>
      {field("isbn", "ISBN (10 or 13 digits)")}
      {field("title", "Title")}
      {field("author", "Author")}
      {field("imprint", "Imprint")}
      {field("genre", "Genre or category")}
      {field("pubDate", "Publication date", "date")}
      <div className="actions"><button type="button" className="Button-uic Button-uic--outlined" onClick={submit}>Add title</button></div>
    </div>
  );
}
