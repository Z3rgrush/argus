import { withCheckDigit } from "../lib/isbn";
import { normalizeIsbn } from "../lib/isbn";
import type { AdAccountCheck, LineItem, Plan, TitleInfo } from "../types";

/** Everything here is sample data. Titles are invented and carry fake ISBNs. */
export const SAMPLE_TITLES: TitleInfo[] = [
  { isbn: withCheckDigit("978125000001"), title: "[Sample] The Last Lighthouse Keeper", author: "Mara Ellison", imprint: "Henry Holt and Co.", genre: "Literary fiction", pubDate: "2027-03-02", comps: ["The Salt Path", "Lessons in Chemistry"], source: "sample" },
  { isbn: withCheckDigit("978125000002"), title: "[Sample] A Short History of Rain", author: "Tomas Reyes", imprint: "Henry Holt and Co.", genre: "Narrative nonfiction", pubDate: "2027-04-13", source: "sample" },
  { isbn: withCheckDigit("978125000003"), title: "[Sample] Murder at the Midnight Market", author: "Priya Nair", imprint: "Minotaur Books", genre: "Cozy mystery", pubDate: "2027-02-09", comps: ["The Thursday Murder Club"], source: "sample" },
  { isbn: withCheckDigit("978125000004"), title: "[Sample] Crownfall", author: "Ada Okonkwo", imprint: "Tor Books", genre: "Fantasy", pubDate: "2027-05-18", source: "sample" },
  { isbn: withCheckDigit("978125000005"), title: "[Sample] Better Meetings, Fewer Of Them", author: "Jonah Whitfield", imprint: "St. Martin's Press", genre: "Business nonfiction", pubDate: "2027-01-26", source: "sample" },
];

/** Stand-in for the live Macmillan title feed. Matches title or author text, or an ISBN prefix of 4+ digits. */
export async function searchTitles(query: string): Promise<TitleInfo[]> {
  const q = query.trim().toLowerCase();
  const digits = normalizeIsbn(query).replace(/\D/g, "");
  await new Promise((r) => setTimeout(r, 150));
  if (q.length < 2) return [];
  return SAMPLE_TITLES.filter(
    (t) => t.title.toLowerCase().includes(q) || t.author.toLowerCase().includes(q) || (digits.length >= 4 && t.isbn.startsWith(digits)),
  );
}

/** Stand-in for Meta's account check. IDs ending 000 are "not shared", ending 999 are "access removed". */
export async function verifyAdAccount(id: string): Promise<AdAccountCheck> {
  await new Promise((r) => setTimeout(r, 400));
  const clean = id.trim();
  if (!/^act_\d{6,20}$/.test(clean)) return { state: "invalid", message: "That doesn’t look like a Meta ad account ID. It starts with act_ followed by numbers." };
  if (clean.endsWith("000")) return { state: "not_shared", message: "This account has not been shared with the Macmillan Business Manager yet." };
  if (clean.endsWith("999")) return { state: "access_removed", message: "Access to this account was removed. Ask your Meta admin to share it again." };
  return { state: "connected", message: "Connected. ARGUS can create campaigns in this account." };
}

export const SEASONS = [
  { id: "spring-27", name: "Spring 2027" },
  { id: "summer-27", name: "Summer 2027" },
];

const lh = SAMPLE_TITLES[0];
export const SAMPLE_PLAN: Plan = {
  source: "rules",
  totalCents: 1_000_000,
  allocations: [
    { platform: "meta", budgetCents: 700_000, reason: "Literary fiction readers are reachable on Facebook and Instagram, and Meta is the platform ARGUS can launch on first." },
    { platform: "google", budgetCents: 200_000, reason: "Search catches readers already looking for the author or comps. Budget is held until Google is connected." },
    { platform: "tiktok", budgetCents: 100_000, reason: "A small test for the BookTok audience. Budget is held until TikTok is connected." },
  ],
  adSets: [
    { id: "as1", name: "Readers of literary fiction", platform: "meta", audience: "Ages 28–64, interested in literary fiction and book clubs", budgetCents: 400_000, reason: "The core audience for the genre.", creative: { headline: "A lighthouse. A secret. A choice.", primaryText: `${lh.title.replace("[Sample] ", "")}, the new novel from ${lh.author}. Pre-order today.` } },
    { id: "as2", name: "Fans of comp titles", platform: "meta", audience: "Followers of The Salt Path and Lessons in Chemistry", budgetCents: 300_000, reason: "Readers of similar books are the likeliest to buy.", creative: { headline: "For readers who loved The Salt Path", primaryText: "A quiet, gripping novel of the sea. Pre-order now." } },
  ],
  reasons: [
    { topic: "Platform mix", text: "Meta gets 70% because it is the only connected platform and the genre skews to its audience." },
    { topic: "Budget split", text: "Every platform gets at least $500, and the split adds up to the approved budget." },
    { topic: "Audiences", text: "One ad set targets the genre, one targets fans of the comp titles listed on the title record." },
    { topic: "Flight dates", text: "The campaign starts three weeks before publication to build pre-orders." },
  ],
};

/** Sample report. Each level adds up to the one above, as a real platform must. */
export const SAMPLE_LINE_ITEMS: LineItem[] = (() => {
  const base = { platform: "meta" as const, frequency: null as number | null };
  const camp = (id: string, title: string, isbn: string, status: LineItem["status"], spend: number, impr: number, clicks: number, results: number): LineItem => ({ ...base, id, parentId: null, level: "campaign", name: title, status, spendCents: spend, impressions: impr, clicks, results, frequency: 2.1, campaignId: id, campaignTitle: title, isbn });
  const kid = (id: string, parent: LineItem, level: "adset" | "ad", name: string, status: LineItem["status"], spend: number, impr: number, clicks: number, results: number, freq: number): LineItem => ({ ...base, id, parentId: parent.id, level, name, status, spendCents: spend, impressions: impr, clicks, results, frequency: freq, campaignId: parent.campaignId, campaignTitle: parent.campaignTitle, isbn: parent.isbn });
  const c1 = camp("c1", "Lighthouse spring launch", lh.isbn, "active", 420_000, 610_000, 9_100, 640);
  const a1 = kid("c1a1", c1, "adset", "Readers of literary fiction", "active", 250_000, 380_000, 5_800, 430, 2.0);
  const a2 = kid("c1a2", c1, "adset", "Fans of comp titles", "active", 170_000, 230_000, 3_300, 210, 2.3);
  const c2 = camp("c2", "Midnight Market cozy push", SAMPLE_TITLES[2].isbn, "paused", 150_000, 240_000, 2_900, 120);
  const b1 = kid("c2a1", c2, "adset", "Cozy mystery readers", "paused", 150_000, 240_000, 2_900, 120, 3.6);
  return [
    c1, a1,
    kid("c1a1x1", a1, "ad", "Cover reveal (image)", "active", 150_000, 230_000, 3_600, 290, 1.9),
    kid("c1a1x2", a1, "ad", "Author quote (image)", "active", 100_000, 150_000, 2_200, 140, 2.2),
    a2,
    kid("c1a2x1", a2, "ad", "Comp title carousel", "active", 170_000, 230_000, 3_300, 210, 2.3),
    c2, b1,
    kid("c2a1x1", b1, "ad", "Market teaser (video)", "disapproved", 150_000, 240_000, 2_900, 120, 3.6),
  ];
})();
