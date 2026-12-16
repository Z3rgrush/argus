import type { GoalType, Plan } from "../../src/types";

/** What the browser sends when someone clicks "Approve and launch". No secrets in here. */
export interface MetaLaunchRequest {
  accountId: string;
  campaign: {
    isbn: string;
    title: string;
    goal: GoalType;
    /** "YYYY-MM-DD" */
    startDate: string;
    endDate: string;
    /** An image already uploaded to this ad account (preferred), and where Meta hosts it. */
    imageHash?: string;
    imageUrl?: string;
    /** A video already uploaded to this ad account. Needs an image too, used as its thumbnail. */
    videoId?: string;
  };
  plan: Pick<Plan, "totalCents" | "allocations" | "adSets">;
}

/** Settings that belong to the server, never to the browser. Read from environment variables. */
export interface MetaConfig {
  /** false = dry run: build and check everything, send nothing to Meta. */
  live: boolean;
  accessToken: string;
  apiVersion: string;
  /** The Facebook Page the ads run as. */
  pageId: string;
  /** Needed only for "orders" campaigns. */
  pixelId?: string;
  /** Everything is created with this status. PAUSED is the safe default. */
  createStatus: "PAUSED" | "ACTIVE";
  /** Where ads send people. {isbn} is replaced. */
  linkTemplate: string;
  /** e.g. "-05:00". Dates in the plan are read as midnight in this offset. */
  utcOffset: string;
  /** Hard ceiling, in cents, on the total this server will send in one launch. */
  maxBudgetCents: number;
  /** What Sales ad sets optimise for. VALUE needs a verified business; OFFSITE_CONVERSIONS (purchases) works for new ones. */
  salesOptimization: "OFFSITE_CONVERSIONS" | "VALUE";
  /** Where remembered Meta interest lookups are saved. */
  cacheFile: string;
  /** If set, only these ad accounts can be launched into. */
  allowedAccounts: string[];
}

export type MetaObjectType = "campaign" | "adset" | "creative" | "ad";

export interface MetaCreated {
  type: MetaObjectType;
  name: string;
  id: string;
}

export interface MetaLaunchResult {
  ok: boolean;
  mode: "dry-run" | "live";
  /** The status everything is created with. */
  createdAs: "PAUSED" | "ACTIVE";
  /** Everything that was (or, in a dry run, would be) created, in order. */
  created: MetaCreated[];
  /** Calls a dry run built, so people can inspect exactly what would be sent. */
  preview?: { path: string; body: Record<string, unknown> }[];
  /** Things that are not blocking in a dry run but would stop a live launch. */
  warnings: string[];
  /** Plan parts that were left out (non-Meta platforms). */
  skipped: string[];
  error?: string;
}

/** A file that now lives in the ad account on Meta. */
export interface MetaAsset {
  kind: "image" | "video";
  /** An image's hash, or a video's ID. This is what ads refer to. */
  id: string;
  /** Where Meta hosts an image. Videos don't get one until Meta finishes processing them. */
  url?: string;
  name: string;
  /** True when nothing was really uploaded (dry run). Such files can't be launched live. */
  dryRun: boolean;
}

export interface MetaUploadResult {
  ok: boolean;
  mode: "dry-run" | "live";
  asset?: MetaAsset;
  error?: string;
}
