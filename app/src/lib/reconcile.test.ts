import { findMismatches, totalsOf } from "./reconcile";
import { SAMPLE_LINE_ITEMS } from "../mock/data";

describe("reconcile", () => {
  it("sample report adds up at every level", () => {
    expect(findMismatches(SAMPLE_LINE_ITEMS)).toEqual([]);
  });
  it("flags a parent whose children do not add up", () => {
    const broken = SAMPLE_LINE_ITEMS.map((r) => (r.id === "c1a1" ? { ...r, spendCents: r.spendCents + 100 } : r));
    expect(findMismatches(broken).map((m) => m.parentId)).toContain("c1a1");
  });
  it("totals count campaigns only", () => {
    expect(totalsOf(SAMPLE_LINE_ITEMS).spend).toBe(570_000);
  });
});
