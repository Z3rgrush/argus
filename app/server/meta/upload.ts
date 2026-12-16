import { LIMITS } from "../../src/lib/uploadRules.ts";
import type { MetaConfig, MetaUploadResult } from "./types.ts";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime"];

export interface UploadInput {
  accountId: string;
  filename: string;
  mime: string;
  bytes: Uint8Array;
}

/** Puts an image or video into the ad account on Meta and returns what ads need to refer to it. Dry run sends nothing. */
export async function uploadToMeta(input: UploadInput, cfg: MetaConfig, fetchImpl: typeof fetch = fetch): Promise<MetaUploadResult> {
  const mode = cfg.live ? "live" : "dry-run";
  const fail = (error: string): MetaUploadResult => ({ ok: false, mode, error });
  const { accountId, mime, bytes } = input;
  const filename = input.filename.replace(/[^\w.\- ]/g, "_").slice(0, 100) || "upload";

  if (!/^act_\d+$/.test(accountId)) return fail("That is not a valid ad account ID.");
  if (cfg.allowedAccounts.length > 0 && !cfg.allowedAccounts.includes(accountId)) return fail("This ad account is not allowed to launch from here.");
  const kind = IMAGE_TYPES.includes(mime) ? "image" : VIDEO_TYPES.includes(mime) ? "video" : null;
  if (!kind) {
    return fail(mime === "image/webp" || mime === "video/webm"
      ? "Meta doesn't accept this format. Use JPEG or PNG for images, MP4 or MOV for video."
      : "This file type can't be uploaded to Meta.");
  }
  if (bytes.byteLength === 0) return fail("That file is empty.");
  if (bytes.byteLength > LIMITS[kind]) return fail(`${kind} files can be at most ${LIMITS[kind] / 1024 / 1024} MB.`);

  if (!cfg.live) return { ok: true, mode, asset: { kind, id: `dry_${kind}_${filename}`, name: filename, dryRun: true } };

  const form = new FormData();
  form.set("access_token", cfg.accessToken);
  const blob = new Blob([bytes as BlobPart], { type: mime });
  if (kind === "image") form.set(filename, blob, filename);
  else { form.set("source", blob, filename); form.set("name", filename); }
  const host = kind === "image" ? "graph.facebook.com" : "graph-video.facebook.com";
  const path = kind === "image" ? "adimages" : "advideos";

  try {
    const res = await fetchImpl(`https://${host}/${cfg.apiVersion}/${accountId}/${path}`, { method: "POST", body: form });
    const json = (await res.json().catch(() => ({}))) as {
      id?: string;
      images?: Record<string, { hash?: string; url?: string }>;
      error?: { message?: string; error_user_msg?: string };
    };
    if (!res.ok) throw new Error(json.error?.error_user_msg ?? json.error?.message ?? `HTTP ${res.status}`);
    if (kind === "image") {
      const img = json.images && Object.values(json.images)[0];
      if (!img?.hash) throw new Error("Meta didn't return an image hash.");
      return { ok: true, mode, asset: { kind, id: img.hash, url: img.url, name: filename, dryRun: false } };
    }
    if (!json.id) throw new Error("Meta didn't return a video ID.");
    return { ok: true, mode, asset: { kind, id: json.id, name: filename, dryRun: false } };
  } catch (e) {
    return fail(`Meta rejected the upload: ${(e as Error).message.split(cfg.accessToken).join("[token]")}`);
  }
}
