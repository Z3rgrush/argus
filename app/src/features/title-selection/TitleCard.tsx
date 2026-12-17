import type { TitleInfo } from "../../types";
import { shortDate } from "../../lib/format";

interface Props {
  title: TitleInfo;
  onSelect?: (t: TitleInfo) => void;
  selected?: boolean;
}

/** One title's essentials: ISBN, title, author, imprint, genre and publication date. */
export function TitleCard({ title, onSelect, selected }: Props) {
  const body = (
    <>
      <div className="cover" aria-hidden="true">{title.coverUrl ? <img src={title.coverUrl} alt="" /> : <span>{title.title.replace("[Sample] ", "").charAt(0)}</span>}</div>
      <div className="title-card-body">
        <strong>{title.title}{title.subtitle ? `: ${title.subtitle}` : ""}</strong>
        <span>{title.author} · {title.imprint}</span>
        <small className="muted">{[title.format, title.genre].filter(Boolean).join(" · ")} · Publishes {shortDate(title.pubDate)}</small>
        <small className="muted">ISBN {title.isbn}</small>
        {title.comps && title.comps.length > 0 && <small className="muted">Comps: {title.comps.join(", ")}</small>}
        {title.source !== "feed" && <span className="Chip-uic">{title.source === "sample" ? "Sample title" : "Added by hand"}</span>}
      </div>
    </>
  );
  return onSelect ? (
    <button type="button" className={`title-card${selected ? " title-card--selected" : ""}`} aria-pressed={selected} onClick={() => onSelect(title)}>{body}</button>
  ) : (
    <div className="title-card">{body}</div>
  );
}
