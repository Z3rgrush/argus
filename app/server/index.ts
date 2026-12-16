import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { readConfig } from "./config.ts";
import { launchToMeta } from "./meta/launch.ts";
import { fileCache } from "./meta/interestCache.ts";
import { createResolver } from "./meta/interests.ts";
import { cacheStatus } from "./meta/refreshInterests.ts";
import { uploadToMeta } from "./meta/upload.ts";
import type { MetaLaunchRequest } from "./meta/types.ts";

if (existsSync("server/.env")) process.loadEnvFile("server/.env");
const cfg = readConfig();
const interestCache = fileCache(cfg.cacheFile);
const resolveAudience = createResolver(cfg, fetch, interestCache);
const PORT = Number(process.env.PORT ?? 8787);

function send(res: import("node:http").ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

/** Reads a request body, giving up if it is bigger than `max` bytes. */
async function readBody(req: import("node:http").IncomingMessage, max: number): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/api/meta/status") {
    // Says how the server is set up, never the secrets themselves.
    return send(res, 200, { mode: cfg.live ? "live" : "dry-run", createStatus: cfg.createStatus, pageConfigured: cfg.pageId !== "" });
  }
  if (req.method === "GET" && req.url === "/api/meta/interests/status") return send(res, 200, cacheStatus(interestCache));
  if (req.method === "POST" && req.url === "/api/meta/upload") {
    // The file itself is the request body. Which account and what it's called travel in headers.
    const bytes = await readBody(req, 30 * 1024 * 1024);
    if (!bytes) return send(res, 413, { ok: false, mode: cfg.live ? "live" : "dry-run", error: "That file is too large." });
    const header = (name: string) => String(req.headers[name] ?? "");
    let filename = "upload";
    try { filename = decodeURIComponent(header("x-filename")); } catch { /* keep the default */ }
    const result = await uploadToMeta({ accountId: header("x-account-id"), filename, mime: header("content-type").split(";")[0], bytes }, cfg);
    return send(res, result.ok ? 200 : 422, result);
  }
  if (req.method === "POST" && req.url === "/api/meta/targeting") {
    // Shows how audience descriptions will be turned into Meta targeting. Reads from Meta, changes nothing.
    const raw = (await readBody(req, 100_000))?.toString() ?? "";
    let audiences: unknown;
    try { audiences = JSON.parse(raw).audiences; } catch { /* handled below */ }
    if (!Array.isArray(audiences) || audiences.length > 20 || !audiences.every((a) => typeof a === "string")) return send(res, 400, { error: "That request was not valid." });
    return send(res, 200, { audiences: await Promise.all((audiences as string[]).map(resolveAudience)) });
  }
  if (req.method === "POST" && req.url === "/api/meta/launch") {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 1_000_000) return send(res, 413, { error: "Request too large." });
    }
    let body: MetaLaunchRequest;
    try {
      body = JSON.parse(raw);
    } catch {
      return send(res, 400, { error: "That request was not valid." });
    }
    const result = await launchToMeta(body, cfg, undefined, resolveAudience);
    return send(res, result.ok ? 200 : 422, result);
  }
  send(res, 404, { error: "Not found." });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`ARGUS server on http://127.0.0.1:${PORT} — ${cfg.live ? "LIVE: will create real objects on Meta" : "DRY RUN: nothing is sent to Meta"} (created as ${cfg.createStatus})`);
});
