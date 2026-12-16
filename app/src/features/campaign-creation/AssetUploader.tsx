import { useRef, useState } from "react";
import type { AssetKind, AssetMeta } from "../../types";
import { checkUpload, LIMITS, MB } from "../../lib/uploadRules";
import { fileSize } from "../../lib/format";

interface Props {
  label: string;
  /** Which kinds this drop zone takes, e.g. ["image", "video"] or ["brief"]. */
  accept: AssetKind[];
  assets: AssetMeta[];
  onChange: (assets: AssetMeta[]) => void;
  /** Set once a campaign is live and no new files may be added. */
  locked?: boolean;
  single?: boolean;
}

const ACCEPT_ATTR: Record<AssetKind, string> = {
  image: "image/png,image/jpeg,image/webp,image/gif",
  video: "video/mp4,video/quicktime,video/webm",
  brief: ".pdf,.docx,.txt,.md",
};

/** Attach images, video or a marketing brief. Files are checked here before they are accepted. */
export function AssetUploader({ label, accept, assets, onChange, locked, single }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);

  const add = (files: FileList | null) => {
    if (!files) return;
    const next: AssetMeta[] = single ? [] : [...assets];
    const bad: string[] = [];
    for (const f of Array.from(files)) {
      const c = checkUpload(f, accept);
      if (c.ok) next.push({ id: `${f.name}-${f.size}-${next.length}`, name: f.name, kind: c.kind, sizeBytes: f.size });
      else bad.push(c.reason);
    }
    setProblems(bad);
    onChange(next);
    if (ref.current) ref.current.value = "";
  };

  const limits = accept.map((k) => `${k} up to ${LIMITS[k] / MB} MB`).join(", ");
  return (
    <div className="assets stack">
      <label className="field">
        <span>{label}</span>
        <input ref={ref} type="file" multiple={!single} disabled={locked} accept={accept.map((k) => ACCEPT_ATTR[k]).join(",")} onChange={(e) => add(e.target.files)} />
        <small className="muted">{locked ? "This campaign is live, so new files can’t be added yet." : `Allowed: ${limits}. SVG is not accepted.`}</small>
      </label>
      {problems.length > 0 && (
        <ul className="error" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
      )}
      {assets.length > 0 && (
        <ul className="asset-list">
          {assets.map((a) => (
            <li key={a.id}>
              <span className="Chip-uic">{a.kind}</span> <span className="asset-name">{a.name}</span> <small className="muted">{fileSize(a.sizeBytes)}</small>
              {!locked && <button type="button" className="Button-uic Button-uic--outlined" onClick={() => onChange(assets.filter((x) => x.id !== a.id))} aria-label={`Remove ${a.name}`}>Remove</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
