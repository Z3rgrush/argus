# ARGUS front-end components

Front-end building blocks for the innovation sprint, in the order set by the component sheet ("Argus Tool Component Analysis"). Everything runs on **sample data** in `src/mock`. There is no server, no real Meta account, and no real title feed.

```bash
cd app
npm install
npm run dev      # http://localhost:3000
npm test
npm run build
```

| Step | Component | Folder | What is in it |
|---|---|---|---|
| 1 | Account | `src/features/account` | `AdAccountSelect` (pre-loaded accounts in `src/mock/accounts.ts`), `PlatformBadge` |
| 2 | Campaign creation | `src/features/campaign-creation`, `src/features/title-selection` | `CampaignCreateForm`, `CampaignBrief`, `AssetUploader`, plus title search inside it: `IsbnSearch` (checks ISBNs), `TitleCard`, `ManualTitleForm` |
| 3 | Planner | `src/features/planner` | `PlanReview`, `PlanOverview`, `BudgetSplitEditor`, `AdSetEditor`, `ReasoningPanel`, `PlanApproveBar` |
| 4 | Launch | `src/features/launch` | `LaunchReview`, `PlanSummary`, `LaunchStatusTimeline` |
| 5 | Reporting | `src/features/reporting` | `ReportingTable` (drill-down), `ReportFilters`, `ReportTotals`, `ExportButtons` (CSV and 3-tab Excel) |

Each component takes its data and its actions as props, so a real backend can be plugged in without changing the component. The places to swap are marked in the props: `search` (title feed), the list of accounts (`src/mock/accounts.ts`) and the `onApproved` / `onLaunch` / `onSubmit` callbacks.

Rules the components already enforce, from the sheet: minimum budget per platform ($500), budget split must add up, Meta must be in the plan, ad copy limits (headline 40, primary text 125), one-person approval, images up to 10 MB, video up to 25 MB, briefs up to 5 MB, no SVG, and report totals that reconcile from ads up to campaigns.

Not in this sprint: multi-title campaigns, manual line-item creation, adding creative to a live campaign (the uploader supports a `locked` state), suggestions, sales attribution, the learning loop.

## Sending a plan to Meta

"Approve and launch" posts the plan to a small server in `server/` (`npm run server`, port 8787; the dev site proxies `/api` to it). The server holds the Meta access token, so it never reaches the browser or this repo.

It creates, in order: one campaign, then for each Meta ad set an ad set, an ad creative and an ad. Everything is created **PAUSED**, the campaign gets a spend cap of the Meta budget +2%, and non-Meta platforms are left out for now.

**Dry run is the default.** With no token, or `META_LIVE` not `true`, the server checks the plan, builds every request and sends nothing. The Launch page lists what it would create.

To go live, copy `server/.env.example` to `server/.env` and fill in:

| Setting | What it is |
| --- | --- |
| `META_ACCESS_TOKEN` | System User token with `ads_management` for the ad accounts |
| `META_PAGE_ID` | Facebook Page the ads run as |
| `META_LIVE` | `true` to send for real |
| `META_PIXEL_ID` | Only for "orders" campaigns |
| `META_CREATE_STATUS` | `PAUSED` (default) or `ACTIVE` |
| `META_ALLOWED_ACCOUNTS` | Optional list of ad accounts that may be launched into |

**Images and video.** When someone adds a picture or video in Campaign creation, it is sent to the chosen ad account on Meta right away (`POST /api/meta/upload`; images go to `adimages`, video to `advideos`). Meta returns an image hash and hosted URL, or a video ID, and the launch step uses those. Ads use the first image and first video added. A video ad also needs an image, which Meta uses as its thumbnail. Meta takes JPEG, PNG or GIF images and MP4 or MOV video, not WebP or WebM. In a dry run, files are checked but not uploaded, and they can't be launched live.

**Targeting.** Each ad set's audience text is turned into Meta targeting. Ages ("18-42", "ages 28–64", "35+", "under 30") and gender ("women") are read from the text. Phrases like "book clubs" or "Followers of The Salt Path" are looked up in Meta's interest search, and a few closely related interests are added (marked "related" on the Launch page). Advantage audience is turned off so Meta can't widen the ages or interests. If no age is written, ages 18 and up are used. If a phrase matches no interest, or Meta can't be reached, a live launch is blocked until the wording is fixed. The Launch page shows the result for each ad set before anything is sent. Location is still US only.

**Remembered interest lookups.** Meta's answers about interests are saved in `server/data/interest-cache.json` (git ignores it), so most lookups skip Meta: searches keep for 7 days, validity checks for 1. `npm run interests:refresh` rebuilds the whole cache: Meta's curated interest tree (about 300 categories) plus a lookup of about 60 publishing terms in `server/meta/seedTerms.ts`. It takes about a minute, and a failed refresh keeps the old cache. Meta's long tail of interests (like Oprah's Book Club) can only be found by search, so the cache grows as new phrases are used. `GET /api/meta/interests/status` says what's in it. If the server's disk is wiped on deploy, the cache simply rebuilds.

**House settings** (`server/meta/preferences.ts`, from a manual Ads Manager Sales setup): ads run on Facebook, Instagram and Threads only, never Audience Network; ages 18–60 when an audience gives none; clicks are tagged `utm_source=Meta&utm_medium={{placement}}&utm_campaign={{adset.id}}&utm_content={{ad.id}}`; Meta's automatic creative changes are switched off. "Amazon orders" campaigns are built as Sales campaigns: each ad set has its own budget (like click-out campaigns), optimised for purchases with the pixel (purchase value needs a verified business: set `META_SALES_OPTIMIZATION=VALUE` once it is), 7-day click and 1-day view attribution, "Order now" button, and the pixel set on each ad. Click-out campaigns stay Traffic campaigns with per-ad-set budgets. Not applied: Advantage+ sales campaign / catalog ads (needs a catalog ID), the account's value rule set, and the Threads profile.

Known gaps: the plan reads dates in `META_UTC_OFFSET`.
