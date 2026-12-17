// @vitest-environment node
import { parseAudience, toMetaTargeting, baseAudience } from "./audience";
import { createResolver } from "./interests";

describe("parseAudience", () => {
  it.each([
    ["18-42", 18, 42],
    ["Ages 28–64, interested in literary fiction", 28, 64],
    ["adults 25 to 34", 25, 34],
    ["42-18", 18, 42],
  ])("reads the age range in %s", (text, lo, hi) => {
    const p = parseAudience(text);
    expect([p.ageMin, p.ageMax]).toEqual([lo, hi]);
  });
  it("reads open-ended ages", () => {
    expect(parseAudience("readers 35+")).toMatchObject({ ageMin: 35, ageMax: undefined });
    expect(parseAudience("over 50")).toMatchObject({ ageMin: 50 });
    expect(parseAudience("under 30")).toMatchObject({ ageMax: 30 });
  });
  it("keeps ages inside what Meta allows", () => {
    expect(parseAudience("ages 10-90")).toMatchObject({ ageMin: 13, ageMax: 65 });
  });
  it("reads gender, but not 'women' as 'men'", () => {
    expect(parseAudience("women 25-45").genders).toEqual([2]);
    expect(parseAudience("men who like thrillers").genders).toEqual([1]);
    expect(parseAudience("book club members").genders).toEqual([]);
  });
  it("splits out interest phrases", () => {
    expect(parseAudience("Ages 28–64, interested in literary fiction and book clubs").terms).toEqual(["literary fiction", "book clubs"]);
    expect(parseAudience("Followers of The Salt Path and Lessons in Chemistry").terms).toEqual(["The Salt Path", "Lessons in Chemistry"]);
    expect(parseAudience("18-42").terms).toEqual([]);
  });
});

describe("toMetaTargeting", () => {
  it("sets strict ages and turns Advantage audience off so Meta can't widen them", () => {
    const t = toMetaTargeting({ ...baseAudience(parseAudience("18-42")), interests: [{ id: "1", name: "Book club", source: "match" }] });
    expect(t).toMatchObject({ age_min: 18, age_max: 42, targeting_automation: { advantage_audience: 0 }, flexible_spec: [{ interests: [{ id: "1", name: "Book club" }] }] });
    expect(t).not.toHaveProperty("genders");
  });
});

describe("createResolver", () => {
  const reply = (data: unknown) => new Response(JSON.stringify({ data }));
  it("finds interests that are about each phrase, adds related ones, and ignores noise", async () => {
    const seen: string[] = [];
    const f = (async (u: URL) => {
      seen.push(`${u.searchParams.get("type")}:${u.searchParams.get("q") ?? u.searchParams.get("interest_list")}`);
      if (u.searchParams.get("type") === "adinterestvalid") {
        // Meta has retired "Book discussion club" here.
        const ids: string[] = JSON.parse(u.searchParams.get("interest_fbid_list")!);
        return reply(ids.map((id) => ({ id, name: "x", valid: id !== "11" })));
      }
      if (u.searchParams.get("type") === "adinterest") {
        // Meta finds nothing for the plural, as it really does.
        if (u.searchParams.get("q") === "book clubs") return reply([]);
        return reply([
          { id: "10", name: "Oprah's Book Club", audience_size_lower_bound: 274030 },
          { id: "11", name: "Book discussion club", audience_size_lower_bound: 5147389 },
          { id: "99", name: "Coffeehouses", audience_size_lower_bound: 411936607 },
        ]);
      }
      return reply([
        { id: "12", name: "Book review blogs (website)", path: ["Interests", "Additional interests"] },
        { id: "13", name: "Mean Girls (movie)", path: ["Interests", "Additional interests"] },
        { id: "14", name: "Community & Club page admins", path: ["Behaviors", "Digital activities"] },
        { id: "10", name: "Oprah's Book Club (television show)", path: ["Interests"] },
      ]);
    }) as unknown as typeof fetch;
    const r = await createResolver({ accessToken: "T", apiVersion: "v23.0" }, f)("Ages 18-42, interested in book clubs");
    expect([r.ageMin, r.ageMax]).toEqual([18, 42]);
    expect(r.interests).toEqual([
      { id: "10", name: "Oprah's Book Club", source: "match" },
      { id: "12", name: "Book review blogs", source: "related" },
    ]);
    expect(seen.slice(0, 2)).toEqual(["adinterest:book clubs", "adinterest:book club"]);
  });
  it("warns (and so blocks a live launch) when nothing matches or Meta can't be reached", async () => {
    const none = createResolver({ accessToken: "T", apiVersion: "v23.0" }, (async () => reply([])) as unknown as typeof fetch);
    expect((await none("interested in zzzz")).warnings[0]).toContain("Describe the readers");
    const down = createResolver({ accessToken: "SECRET", apiVersion: "v23.0" }, (async () => new Response(JSON.stringify({ error: { message: "expired SECRET" } }), { status: 400 })) as unknown as typeof fetch);
    const r = await down("book clubs");
    expect(r.warnings[0]).toContain("[token]");
    expect(r.warnings[0]).not.toContain("SECRET");
  });
  it("still reads ages with no token, and says interests weren't looked up", async () => {
    const r = await createResolver({ accessToken: "", apiVersion: "v23.0" })("18-42, book clubs");
    expect(r).toMatchObject({ ageMin: 18, ageMax: 42, interests: [] });
    expect(r.notes.join()).toContain("No Meta token");
  });
});
