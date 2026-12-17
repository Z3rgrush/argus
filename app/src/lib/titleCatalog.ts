import type { TitleInfo } from "../types";
import { normalizeIsbn } from "./isbn";
// The title list exported from Snowflake (one row per format). Bundled into the app for now.
import holtCsv from "../../../data/holt_titles.csv?raw";

/** Reads CSV text, including quoted cells that contain commas, quotes or line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); if (row.some((x) => x !== "")) rows.push(row); }
  return rows;
}

/** "Cummins, Jeanine" becomes "Jeanine Cummins". Several authors are left as they are. */
export function displayAuthor(a: string): string {
  const parts = a.split(",").map((s) => s.trim());
  return parts.length === 2 && parts[0] && parts[1] && !/[;&]| and /i.test(a) ? `${parts[1]} ${parts[0]}` : a.trim();
}

/** Turns the title export into the shape the app uses. Rows without an ISBN are skipped. */
export function titlesFromCsv(text: string): TitleInfo[] {
  const [head, ...rows] = parseCsv(text);
  if (!head) return [];
  const col = (r: string[], name: string) => (r[head.indexOf(name)] ?? "").trim();
  const out: TitleInfo[] = [];
  for (const r of rows) {
    const isbn = normalizeIsbn(col(r, "ISBN13"));
    const title = col(r, "TITLE_NAME");
    if (isbn.length !== 13 || !title) continue;
    const sub = col(r, "SUB_TITLE_NAME");
    out.push({
      isbn,
      title,
      subtitle: sub || undefined,
      author: displayAuthor(col(r, "AUTHOR")),
      imprint: col(r, "PUBLIC_IMPRINT_NAME"),
      genre: col(r, "BISAC_CATEGORY_1"),
      pubDate: col(r, "PUBLICATION_DATE"),
      format: col(r, "FORMAT_DESCR") || undefined,
      coverUrl: col(r, "COVER_IMAGE_URL") || undefined,
      source: "feed",
    });
  }
  return out;
}

export const CATALOG: TitleInfo[] = titlesFromCsv(holtCsv);

const MAX_RESULTS = 25;
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Finds books by ISBN (any 4+ digit start), title, subtitle or author. Every word typed must match.
 * Titles that start with the search come first, then titles that contain it, then author matches.
 */
export function searchCatalog(titles: TitleInfo[], query: string): TitleInfo[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const digits = normalizeIsbn(query).replace(/\D/g, "");
  const isIsbnQuery = digits.length >= 4 && /^[\d\-\sx]+$/i.test(query.trim());
  const words = q.split(" ");
  const scored: { t: TitleInfo; score: number }[] = [];
  for (const t of titles) {
    let score = -1;
    if (isIsbnQuery) {
      if (t.isbn.startsWith(digits)) score = 0;
    } else {
      const name = norm(t.title);
      const full = norm(`${t.title} ${t.subtitle ?? ""}`);
      const author = norm(t.author);
      if (name.startsWith(q)) score = 1;
      else if (name.includes(q)) score = 2;
      else if (words.every((w) => full.includes(w))) score = 3;
      else if (author.includes(q) || words.every((w) => author.includes(w))) score = 4;
      else if (words.every((w) => `${full} ${author}`.includes(w))) score = 5;
    }
    if (score >= 0) scored.push({ t, score });
  }
  // Same score: earliest publication date first would bury new books, so newest first.
  scored.sort((a, b) => a.score - b.score || b.t.pubDate.localeCompare(a.t.pubDate) || a.t.title.localeCompare(b.t.title));
  return scored.slice(0, MAX_RESULTS).map((s) => s.t);
}

/** The search the Campaign creation step uses. */
export async function searchTitles(query: string): Promise<TitleInfo[]> {
  return searchCatalog(CATALOG, query);
}
