import type { MetaLaunchRequest, MetaLaunchResult } from "../../server/meta/types";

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
