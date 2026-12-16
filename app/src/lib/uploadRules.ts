import type { AssetKind } from "../types";

export const MB = 1024 * 1024;
export const LIMITS: Record<AssetKind, number> = { image: 10 * MB, video: 25 * MB, brief: 5 * MB };

const IMAGE = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const VIDEO = ["video/mp4", "video/quicktime", "video/webm"];
const BRIEF = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export type UploadCheck = { ok: true; kind: AssetKind } | { ok: false; reason: string };

const mbText = (n: number) => `${n / MB} MB`;

/**
 * Decide whether a file may be attached, and as what. SVG is refused on purpose: it can carry
 * script. `wanted` says which kinds this drop zone accepts.
 */
export function checkUpload(file: { name: string; type: string; size: number }, wanted: AssetKind[]): UploadCheck {
  const kind: AssetKind | null = IMAGE.includes(file.type) ? "image" : VIDEO.includes(file.type) ? "video" : BRIEF.includes(file.type) ? "brief" : null;
  if (file.type === "image/svg+xml" || /\.svgz?$/i.test(file.name)) return { ok: false, reason: `${file.name}: SVG images are not allowed. Use PNG, JPEG, WebP or GIF.` };
  if (!kind) return { ok: false, reason: `${file.name}: this file type is not supported.` };
  if (!wanted.includes(kind)) return { ok: false, reason: `${file.name}: a ${kind} cannot be added here.` };
  if (file.size > LIMITS[kind]) return { ok: false, reason: `${file.name}: ${kind} files can be at most ${mbText(LIMITS[kind])}.` };
  return { ok: true, kind };
}
