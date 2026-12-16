import { existsSync } from "node:fs";
import { readConfig } from "./config.ts";
import { fileCache } from "./meta/interestCache.ts";
import { refreshInterestCache } from "./meta/refreshInterests.ts";

if (existsSync("server/.env")) process.loadEnvFile("server/.env");
const cfg = readConfig();
const account = cfg.allowedAccounts[0];
if (!account) { console.error("Set META_ALLOWED_ACCOUNTS (or at least one ad account) in server/.env; the tree is read through an ad account."); process.exit(1); }

const cache = fileCache(cfg.cacheFile);
console.log(`Refreshing interest cache from Meta (${cfg.cacheFile})…`);
try {
  const r = await refreshInterestCache(cfg, account, cache, fetch, undefined, (d, n) => { if (d % 10 === 0 || d === n) console.log(`  ${d}/${n} terms`); });
  console.log(`Done. ${r.browseNodes} categories, ${r.termsLooked} terms looked up, ${r.entries} entries saved.${r.termsFailed.length ? ` Failed: ${r.termsFailed.join(", ")}` : ""}`);
} catch (e) {
  console.error(`Refresh failed: ${(e as Error).message}`);
  process.exit(1);
}
