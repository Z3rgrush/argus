/** Strip spaces and hyphens, and upper-case a trailing X. */
export const normalizeIsbn = (raw: string): string => raw.replace(/[\s-]/g, "").toUpperCase();

function isbn13CheckDigit(first12: string): number {
  const sum = [...first12].reduce((acc, ch, i) => acc + Number(ch) * (i % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10;
}

function isbn10Valid(isbn: string): boolean {
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;
  const sum = [...isbn].reduce((acc, ch, i) => acc + (ch === "X" ? 10 : Number(ch)) * (10 - i), 0);
  return sum % 11 === 0;
}

/** Convert a valid ISBN-10 to ISBN-13 (978 prefix). Returns null when the input is not a valid ISBN-10. */
export function isbn10To13(isbn10: string): string | null {
  const s = normalizeIsbn(isbn10);
  if (!isbn10Valid(s)) return null;
  const first12 = "978" + s.slice(0, 9);
  return first12 + isbn13CheckDigit(first12);
}

/** Return the ISBN-13 for a valid ISBN-10 or ISBN-13, or null when it is not valid. */
export function toIsbn13(raw: string): string | null {
  const s = normalizeIsbn(raw);
  if (/^\d{13}$/.test(s)) return isbn13CheckDigit(s.slice(0, 12)) === Number(s[12]) ? s : null;
  if (s.length === 10) return isbn10To13(s);
  return null;
}

/** Build a valid ISBN-13 from its first 12 digits (used for sample data). */
export const withCheckDigit = (first12: string): string => first12 + isbn13CheckDigit(first12);
