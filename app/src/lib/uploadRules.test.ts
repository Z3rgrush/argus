import { checkUpload, MB } from "./uploadRules";

describe("checkUpload", () => {
  it("refuses SVG", () => {
    expect(checkUpload({ name: "a.svg", type: "image/svg+xml", size: 100 }, ["image"]).ok).toBe(false);
  });
  it("refuses an 11 MB image", () => {
    expect(checkUpload({ name: "a.png", type: "image/png", size: 11 * MB }, ["image"]).ok).toBe(false);
  });
  it("takes a video where videos are wanted", () => {
    expect(checkUpload({ name: "a.mp4", type: "video/mp4", size: 5 * MB }, ["image", "video"])).toEqual({ ok: true, kind: "video" });
  });
  it("refuses a video in the brief box", () => {
    expect(checkUpload({ name: "a.mp4", type: "video/mp4", size: 5 * MB }, ["brief"]).ok).toBe(false);
  });
});
