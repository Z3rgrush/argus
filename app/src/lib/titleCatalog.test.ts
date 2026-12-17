import { CATALOG, displayAuthor, parseCsv, searchCatalog, titlesFromCsv } from "./titleCatalog";

describe("title catalog", () => {
  it("loads every title from the export with a valid ISBN", () => {
    expect(CATALOG.length).toBeGreaterThan(600);
    expect(CATALOG.every((t) => t.isbn.length === 13 && t.title)).toBe(true);
    expect(new Set(CATALOG.map((t) => t.isbn)).size).toBe(CATALOG.length);
  });
  it("reads quoted cells with commas, quotes and line breaks", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi""\nthere"\n')).toEqual([["a", "b"], ["x, y", 'say "hi"\nthere']]);
  });
  it("turns an export row into a title", () => {
    const [t] = titlesFromCsv("TITLE_NAME,SUB_TITLE_NAME,AUTHOR,ISBN13,PUBLICATION_DATE,FORMAT_DESCR\nSpeak to Me of Home,A Novel,\"Cummins, Jeanine\",9781250759382,2026-05-12,Trade Paperback\n");
    expect(t).toMatchObject({ isbn: "9781250759382", title: "Speak to Me of Home", subtitle: "A Novel", author: "Jeanine Cummins", format: "Trade Paperback", source: "feed" });
  });
  it("flips Last, First but leaves several authors alone", () => {
    expect(displayAuthor("Garza, Kimberly")).toBe("Kimberly Garza");
    expect(displayAuthor("Smith, A., Jones, B.")).toBe("Smith, A., Jones, B.");
  });
  it("finds a book by title, author or ISBN", () => {
    expect(searchCatalog(CATALOG, "speak to me of home")[0].isbn).toBe("9781250759382");
    expect(searchCatalog(CATALOG, "jeanine cummins").some((t) => t.isbn === "9781250759382")).toBe(true);
    expect(searchCatalog(CATALOG, "cummins jeanine").some((t) => t.isbn === "9781250759382")).toBe(true);
    expect(searchCatalog(CATALOG, "978-1-250-75938")[0].isbn).toBe("9781250759382");
  });
  it("ignores one-letter searches and caps the list", () => {
    expect(searchCatalog(CATALOG, "a")).toEqual([]);
    expect(searchCatalog(CATALOG, "the").length).toBeLessThanOrEqual(25);
    expect(searchCatalog(CATALOG, "zzzzqqq")).toEqual([]);
  });
});
