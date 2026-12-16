import type { MetaConfig } from "./types.ts";

/** One thing the launch code needs from Meta: create an object, get its ID back. */
export interface MetaClient {
  post(path: string, body: Record<string, unknown>): Promise<{ id: string }>;
}

/** The real thing. The access token stays on the server and is stripped from any error text. */
export function graphClient(cfg: Pick<MetaConfig, "accessToken" | "apiVersion">, fetchImpl: typeof fetch = fetch): MetaClient {
  return {
    async post(path, body) {
      const form = new URLSearchParams();
      for (const [k, v] of Object.entries(body)) form.set(k, typeof v === "string" ? v : JSON.stringify(v));
      form.set("access_token", cfg.accessToken);
      const res = await fetchImpl(`https://graph.facebook.com/${cfg.apiVersion}/${path}`, { method: "POST", body: form });
      const json = (await res.json().catch(() => ({}))) as { id?: string; error?: { message?: string; error_user_msg?: string; code?: number } };
      if (!res.ok || !json.id) {
        const detail = json.error?.error_user_msg ?? json.error?.message ?? `HTTP ${res.status}`;
        throw new Error(detail.split(cfg.accessToken).join("[token]"));
      }
      return { id: json.id };
    },
  };
}

/** Sends nothing. Remembers each call so the preview can show what would have gone out. */
export function dryRunClient(): MetaClient & { calls: { path: string; body: Record<string, unknown> }[] } {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  return {
    calls,
    async post(path, body) {
      calls.push({ path, body });
      return { id: `dry_${calls.length}` };
    },
  };
}
