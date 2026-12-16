import type { ResolvedAudience } from "../../server/meta/audience";
import type { MetaLaunchRequest, MetaLaunchResult, MetaUploadResult } from "../../server/meta/types";

/** Sends the approved plan to our own server, which talks to Meta. Never throws: problems come back as a result with an error. */
export async function launchToMeta(req: MetaLaunchRequest): Promise<MetaLaunchResult> {
  const failed = (error: string): MetaLaunchResult => ({ ok: false, mode: "dry-run", createdAs: "PAUSED", created: [], warnings: [], skipped: [], error });
  try {
    const res = await fetch("/api/meta/launch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
    const json = await res.json().catch(() => null);
    return json && typeof json === "object" && "ok" in json ? (json as MetaLaunchResult) : failed(json?.error ?? `The server answered with an error (${res.status}).`);
  } catch {
    return failed("Can't reach the ARGUS server. Start it with: npm run server");
  }
}

/** Sends one image or video to the ad account on Meta, through our server. Never throws. */
export async function uploadAsset(accountId: string, file: File): Promise<MetaUploadResult> {
  const failed = (error: string): MetaUploadResult => ({ ok: false, mode: "dry-run", error });
  try {
    const res = await fetch("/api/meta/upload", {
      method: "POST",
      headers: { "Content-Type": file.type, "X-Account-Id": accountId, "X-Filename": encodeURIComponent(file.name) },
      body: file,
    });
    const json = await res.json().catch(() => null);
    return json && typeof json === "object" && "ok" in json ? (json as MetaUploadResult) : failed(json?.error ?? `The server answered with an error (${res.status}).`);
  } catch {
    return failed("Can't reach the ARGUS server. Start it with: npm run server");
  }
}

/** Asks the server how each audience description will be targeted on Meta. Resolves to null if it can't be reached. */
export async function previewTargeting(audiences: string[]): Promise<ResolvedAudience[] | null> {
  try {
    const res = await fetch("/api/meta/targeting", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audiences }) });
    const json = await res.json().catch(() => null);
    return res.ok && Array.isArray(json?.audiences) ? json.audiences : null;
  } catch {
    return null;
  }
}
