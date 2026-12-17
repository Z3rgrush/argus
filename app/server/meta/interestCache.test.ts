// @vitest-environment node
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileCache, memoryCache } from "./interestCache";
import { createResolver } from "./interests";
import { cacheStatus, refreshInterestCache } from "./refreshInterests";

const ok = (data: unknown) => new Response(JSON.stringify({ data }));
/** A pretend Meta that knows about book clubs, and counts how often it is asked. */
function fakeMeta() {
  const calls: string[] = [];
  const f = (async (u: URL) => {
    const type = u.searchParams.get("type");
    calls.push(type ?? "browse");
    if (u.pathname.endsWith("targetingbrowse")) return ok([{ name: "__ROOT__" }, { name: "Interests" }, { id: "6003462707303", name: "Books", path: ["Interests"] }]);
    if (type === "adinterestvalid") return ok(JSON.parse(u.searchParams.get("interest_fbid_list")!).map((id: string) => ({ id, valid: true })));
    if (type === "adinterest") return ok([{ id: "10", name: "Oprah's Book Club", audience_size_lower_bound: 5 }]);
    return ok([]);
  }) as unknown as typeof fetch;
  return { f, calls };
}
const cfg = { accessToken: "T", apiVersion: "v23.0" };

describe("interest cache", () => {
  it("forgets entries older than the limit", () => {
    const c = memoryCache();
    c.set("a", 1);
    expect(c.get("a", 1000)).toBe(1);
    expect(c.get("a", -1)).toBeUndefined();
  });
  it("saves to a file and loads it back, and shrugs off a broken file", () => {
    const path = join(mkdtempSync(join(tmpdir(), "argus-")), "sub", "cache.json");
    const a = fileCache(path);
    a.set("k", { x: 1 });
    a.flush();
    expect(JSON.parse(readFileSync(path, "utf8")).entries.k.value).toEqual({ x: 1 });
    expect(fileCache(path).get("k", 1000)).toEqual({ x: 1 });
    require("node:fs").writeFileSync(path, "not json");
    expect(fileCache(path).get("k", 1000)).toBeUndefined();
  });
  it("lets the resolver skip Meta for things it already looked up, even in a new resolver", async () => {
    const { f, calls } = fakeMeta();
    const cache = memoryCache();
    await createResolver(cfg, f, cache)("book club");
    const first = calls.length;
    expect(first).toBeGreaterThan(0);
    const r = await createResolver(cfg, f, cache)("book club");
    expect(calls.length).toBe(first);
    expect(r.interests[0].name).toBe("Oprah's Book Club");
  });
});

describe("refreshInterestCache", () => {
  it("stores the tree and every term, then replaces the old cache", async () => {
    const { f } = fakeMeta();
    const cache = memoryCache();
    cache.set("old", 1);
    const r = await refreshInterestCache(cfg, "act_1", cache, f, ["book club", "mystery"]);
    expect(r).toMatchObject({ browseNodes: 2, termsLooked: 2, termsFailed: [] });
    expect(cache.get("old", 1000)).toBeUndefined();
    expect(cacheStatus(cache).browseNodes).toBe(2);
  });
  it("keeps the old cache if every lookup fails", async () => {
    const f = (async (u: URL) => u.pathname.endsWith("targetingbrowse") ? ok([{ name: "Books" }]) : new Response(JSON.stringify({ error: { message: "down" } }), { status: 500 })) as unknown as typeof fetch;
    const cache = memoryCache();
    cache.set("old", 1);
    await expect(refreshInterestCache(cfg, "act_1", cache, f, ["alpha", "bravo"])).rejects.toThrow("old cache was kept");
    expect(cache.get("old", 1000)).toBe(1);
  });
  it("won't run without a token", async () => {
    await expect(refreshInterestCache({ ...cfg, accessToken: "" }, "act_1", memoryCache())).rejects.toThrow("No Meta token");
  });
});
