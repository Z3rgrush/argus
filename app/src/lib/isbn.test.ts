import { toIsbn13, isbn10To13, withCheckDigit } from "./isbn";

describe("isbn", () => {
  it("accepts a valid ISBN-13 with hyphens", () => {
    expect(toIsbn13("978-0-306-40615-7")).toBe("9780306406157");
  });
  it("rejects a typo", () => {
    expect(toIsbn13("9780306406158")).toBeNull();
  });
  it("converts a valid ISBN-10", () => {
    expect(isbn10To13("0306406152")).toBe("9780306406157");
  });
  it("builds sample ISBNs that pass the check", () => {
    expect(toIsbn13(withCheckDigit("978125000001"))).not.toBeNull();
  });
});
