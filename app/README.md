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
