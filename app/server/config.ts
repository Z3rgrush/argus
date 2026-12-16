import type { MetaConfig } from "./meta/types.ts";

/**
 * Reads settings from environment variables (or a local server/.env file, which git ignores).
 * With no META_ACCESS_TOKEN, or META_LIVE not set to "true", the server runs as a dry run.
 */
export function readConfig(env: NodeJS.ProcessEnv = process.env): MetaConfig {
  const token = env.META_ACCESS_TOKEN ?? "";
  return {
    live: env.META_LIVE === "true" && token !== "",
    accessToken: token,
    apiVersion: env.META_API_VERSION ?? "v23.0",
    pageId: env.META_PAGE_ID ?? "",
    pixelId: env.META_PIXEL_ID || undefined,
    createStatus: env.META_CREATE_STATUS === "ACTIVE" ? "ACTIVE" : "PAUSED",
    linkTemplate: env.META_LINK_TEMPLATE ?? "https://us.macmillan.com/books/{isbn}",
    utcOffset: env.META_UTC_OFFSET ?? "-05:00",
    maxBudgetCents: Number(env.META_MAX_BUDGET_CENTS ?? 2_500_000),
    salesOptimization: env.META_SALES_OPTIMIZATION === "VALUE" ? "VALUE" : "OFFSITE_CONVERSIONS",
    cacheFile: env.META_CACHE_FILE ?? "server/data/interest-cache.json",
    allowedAccounts: (env.META_ALLOWED_ACCOUNTS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  };
}
