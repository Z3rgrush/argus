// @vitest-environment node
import { readConfig } from "../config";
import { uploadToMeta } from "./upload";

const live = { ...readConfig({}), live: true, accessToken: "SECRET", allowedAccounts: ["act_1"] };
const png = { accountId: "act_1", filename: "cover.png", mime: "image/png", bytes: new Uint8Array([1, 2, 3]) };
const reply = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("uploadToMeta", () => {
  it("dry run: checks the file, sends nothing, and marks it as not really uploaded", async () => {
    const r = await uploadToMeta(png, { ...live, live: false }, (() => { throw new Error("must not be called"); }) as unknown as typeof fetch);
    expect(r.ok && r.asset).toMatchObject({ kind: "image", dryRun: true });
  });
  it("live image: returns the hash and the hosted URL", async () => {
    const r = await uploadToMeta(png, live, reply({ images: { "cover.png": { hash: "H1", url: "https://scontent/x.png" } } }));
    expect(r.asset).toEqual({ kind: "image", id: "H1", url: "https://scontent/x.png", name: "cover.png", dryRun: false });
  });
  it("live video: returns the video ID, from the video host", async () => {
    let url = "";
    const f = (async (u: string) => { url = u; return new Response(JSON.stringify({ id: "777" })); }) as unknown as typeof fetch;
    const r = await uploadToMeta({ ...png, filename: "a.mp4", mime: "video/mp4" }, live, f);
    expect(r.asset).toMatchObject({ kind: "video", id: "777" });
    expect(url).toContain("graph-video.facebook.com");
    expect(url).toContain("act_1/advideos");
  });
  it("refuses other accounts, formats Meta can't take, empty and oversized files", async () => {
    expect((await uploadToMeta({ ...png, accountId: "act_9" }, live)).error).toContain("not allowed");
    expect((await uploadToMeta({ ...png, mime: "image/webp" }, live)).error).toContain("JPEG or PNG");
    expect((await uploadToMeta({ ...png, mime: "image/svg+xml" }, live)).error).toContain("can't be uploaded");
    expect((await uploadToMeta({ ...png, bytes: new Uint8Array(0) }, live)).error).toContain("empty");
    expect((await uploadToMeta({ ...png, bytes: new Uint8Array(11 * 1024 * 1024) }, live)).error).toContain("10 MB");
  });
  it("reports Meta's reason and never leaks the token", async () => {
    const r = await uploadToMeta(png, live, reply({ error: { message: "Bad token SECRET" } }, 400));
    expect(r.ok).toBe(false);
    expect(r.error).toContain("[token]");
    expect(r.error).not.toContain("SECRET");
  });
});
