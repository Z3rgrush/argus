export type Platform = "meta" | "google" | "tiktok" | "amazon";
export type GoalType = "clickouts" | "orders";
export type CampaignStatus = "draft" | "approved" | "scheduled" | "live" | "completed";

/** Minimum fields the sheet asks for: ISBN, title, author, imprint, genre, publication date. */
export interface TitleInfo {
  isbn: string;
  title: string;
  /** e.g. "A Novel" */
  subtitle?: string;
  author: string;
  imprint: string;
  genre: string;
  /** e.g. "Hardcover", "Trade Paperback" */
  format?: string;
  /** "YYYY-MM-DD" */
  pubDate: string;
  /** Optional extras (not needed this sprint). */
  coverUrl?: string;
  comps?: string[];
  source: "feed" | "sample" | "manual";
}

export type AssetKind = "image" | "video" | "brief";
export interface AssetMeta {
  id: string;
  name: string;
  kind: AssetKind;
  sizeBytes: number;
  /** Set for images and video once they are sent to the ad account on Meta. */
  upload?: { state: "uploading" | "done" | "error"; message?: string; remoteId?: string; url?: string; dryRun?: boolean };
}

export interface NewCampaignInput {
  isbn: string;
  /** The book's title as shown to the user. */
  title: string;
  description: string;
  audience: string;
  /** Money is always in cents. */
  budgetCents: number;
  goal: GoalType;
  startDate: string;
  endDate: string;
  assets: AssetMeta[];
}

export interface Allocation {
  platform: Platform;
  budgetCents: number;
  reason: string;
}

export interface Creative {
  headline: string;
  primaryText: string;
}

export interface AdSet {
  id: string;
  name: string;
  platform: Platform;
  audience: string;
  budgetCents: number;
  reason: string;
  creative: Creative;
}

export interface Plan {
  source: "claude" | "rules";
  totalCents: number;
  allocations: Allocation[];
  adSets: AdSet[];
  /** Plain-language reasons shown next to the plan. */
  reasons: { topic: string; text: string }[];
}

export interface LineItem {
  id: string;
  parentId: string | null;
  level: "campaign" | "adset" | "ad";
  name: string;
  platform: Platform;
  status: "active" | "paused" | "disapproved" | "completed";
  spendCents: number;
  impressions: number;
  clicks: number;
  results: number;
  frequency: number | null;
  campaignId: string;
  campaignTitle: string;
  isbn: string;
}

export interface AdAccount {
  /** The Meta ad account ID, e.g. act_1234567890. */
  id: string;
  name: string;
}
