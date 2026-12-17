import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

interface Entry { at: number; value: unknown }

/** Remembers what Meta said about interests, so most lookups don't need to ask Meta again. */
export interface InterestCache {
  /** The remembered value, unless it is older than `maxAgeMs`. */
  get<T>(key: string, maxAgeMs: number): T | undefined;
  set(key: string, value: unknown): void;
  /** Throws away everything and keeps only `entries`. Used by a full refresh. */
  replaceAll(entries: Record<string, Entry>): void;
  entries(): Record<string, Entry>;
  /** Writes to disk now (file-backed caches only). */
  flush(): void;
}

export const DAY = 24 * 60 * 60 * 1000;

export function memoryCache(): InterestCache {
  let map: Record<string, Entry> = {};
  return {
    get: <T>(key: string, maxAgeMs: number) => {
      const e = map[key];
      return e && Date.now() - e.at < maxAgeMs ? (e.value as T) : undefined;
    },
    set: (key, value) => { map[key] = { at: Date.now(), value }; },
    replaceAll: (entries) => { map = { ...entries }; },
    entries: () => map,
    flush: () => {},
  };
}

/** Same, but saved to a JSON file so it survives restarts. A missing or broken file just means an empty cache. */
export function fileCache(path: string): InterestCache {
  const mem = memoryCache();
  try {
    if (existsSync(path)) mem.replaceAll(JSON.parse(readFileSync(path, "utf8")).entries ?? {});
  } catch { /* start empty */ }

  let timer: NodeJS.Timeout | null = null;
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    mkdirSync(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, JSON.stringify({ savedAt: new Date().toISOString(), entries: mem.entries() }));
    renameSync(tmp, path); // so a crash never leaves half a file
  };
  const later = () => { if (!timer) { timer = setTimeout(flush, 500); timer.unref(); } };
  return {
    get: mem.get,
    set: (k, v) => { mem.set(k, v); later(); },
    replaceAll: (e) => { mem.replaceAll(e); later(); },
    entries: mem.entries,
    flush,
  };
}
