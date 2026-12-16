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
  /**
   * If given, each image or video is sent here as soon as it is added (to Meta, in the app).
   * It says what happened, and the list shows it next to the file.
   */
  upload?: (file: File, kind: AssetKind) => Promise<NonNullable<AssetMeta["upload"]>>;
}

const ACCEPT_ATTR: Record<AssetKind, string> = {
  image: "image/png,image/jpeg,image/webp,image/gif",
  video: "video/mp4,video/quicktime,video/webm",
  brief: ".pdf,.docx,.txt,.md",
};

/** Attach images, video or a marketing brief. Files are checked here before they are accepted. */
export function AssetUploader({ label, accept, assets, onChange, locked, single, upload }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  // Uploads finish after the list may have changed, so always build on the latest list.
  const latest = useRef(assets);
  latest.current = assets;
  const [problems, setProblems] = useState<string[]>([]);

  const add = (files: FileList | null) => {
    if (!files) return;
    const next: AssetMeta[] = single ? [] : [...assets];
    const bad: string[] = [];
    const toSend: { id: string; file: File; kind: AssetKind }[] = [];
    for (const f of Array.from(files)) {
      const c = checkUpload(f, accept);
      if (!c.ok) { bad.push(c.reason); continue; }
      const id = `${f.name}-${f.size}-${next.length}`;
      const sends = upload && (c.kind === "image" || c.kind === "video");
      next.push({ id, name: f.name, kind: c.kind, sizeBytes: f.size, ...(sends ? { upload: { state: "uploading" as const } } : {}) });
      if (sends) toSend.push({ id, file: f, kind: c.kind });
    }
    setProblems(bad);
    latest.current = next;
    onChange(next);
    for (const s of toSend) {
      void upload!(s.file, s.kind).then((result) => {
        latest.current = latest.current.map((a) => (a.id === s.id ? { ...a, upload: result } : a));
        onChange(latest.current);
      });
    }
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
              {a.upload && <small className={a.upload.state === "error" ? "error" : "muted"} role={a.upload.state === "error" ? "alert" : undefined}>{uploadText(a.upload)}</small>}
              {!locked && <button type="button" className="Button-uic Button-uic--outlined" onClick={() => onChange(assets.filter((x) => x.id !== a.id))} aria-label={`Remove ${a.name}`}>Remove</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function uploadText(u: NonNullable<AssetMeta["upload"]>): string {
  if (u.state === "uploading") return "Uploading to Meta…";
  if (u.state === "error") return u.message ?? "The upload failed. Remove the file and try again.";
  return u.dryRun ? "Dry run: checked, not uploaded to Meta" : "Uploaded to Meta";
}
