import { useState } from "react";
import type { AssetKind, AssetMeta, GoalType, NewCampaignInput, TitleInfo } from "../../types";
import { dollarsToCents, money } from "../../lib/format";
import { IsbnSearch } from "../title-selection/IsbnSearch";
import { TitleCard } from "../title-selection/TitleCard";
import { ManualTitleForm } from "../title-selection/ManualTitleForm";
import { searchTitles } from "../../lib/titleCatalog";
import { AssetUploader } from "./AssetUploader";
import { CampaignBrief } from "./CampaignBrief";

interface Props {
  search?: (q: string) => Promise<TitleInfo[]>;
  onSubmit: (input: NewCampaignInput) => void;
  /** Sends a picture or video to the ad platform when it is added. Without it, files are only checked. */
  uploadAsset?: (file: File, kind: AssetKind) => Promise<NonNullable<AssetMeta["upload"]>>;
}

const MIN_BUDGET_CENTS = 50_000;

/**
 * Create a campaign: find the title, describe it (or attach a brief), add creative, set budget and goal.
 * One title per campaign for now. Multi-title campaigns are an open question in the sheet.
 */
export function CampaignCreateForm({ search = searchTitles, onSubmit, uploadAsset }: Props) {
  const [title, setTitle] = useState<TitleInfo | null>(null);
  const [brief, setBrief] = useState({ description: "", audience: "", brief: [] as AssetMeta[] });
  const [creative, setCreative] = useState<AssetMeta[]>([]);
  const [budget, setBudget] = useState("");
  const [goal, setGoal] = useState<GoalType>("clickouts");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    const cents = dollarsToCents(budget);
    if (!title) errs.push("Choose a title.");
    if (!brief.description.trim() && brief.brief.length === 0) errs.push("Describe the campaign or upload a brief.");
    if (cents === null || cents < MIN_BUDGET_CENTS) errs.push(`Enter a budget of at least ${money(MIN_BUDGET_CENTS)}.`);
    if (creative.some((a) => a.upload?.state === "uploading")) errs.push("Wait for the uploads to finish.");
    if (creative.some((a) => a.upload?.state === "error")) errs.push("Remove the files that failed to upload, or try them again.");
    if (!start || !end) errs.push("Choose a start and end date.");
    else if (end < start) errs.push("The end date can’t be before the start date.");
    setErrors(errs);
    if (errs.length || !title || cents === null) return;
    onSubmit({
      isbn: title.isbn, title: title.title, description: brief.description.trim(), audience: brief.audience.trim(),
      budgetCents: cents, goal, startDate: start, endDate: end, assets: [...brief.brief, ...creative],
    });
  };

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label="Create a campaign">
      <div className="card stack">
        <h3>1. Select a title</h3>
        {title ? (
          <>
            <TitleCard title={title} />
            <div className="actions"><button type="button" className="Button-uic Button-uic--outlined" onClick={() => setTitle(null)}>Change title</button></div>
          </>
        ) : (
          <>
            <IsbnSearch search={search} onSelect={setTitle} />
            <details><summary>Can’t find it? Add the title by hand</summary><ManualTitleForm onSubmit={setTitle} /></details>
          </>
        )}
      </div>
      <div className="card stack">
        <h3>2. About the campaign</h3>
        <CampaignBrief {...brief} onChange={setBrief} />
        <AssetUploader label="Images and video" accept={["image", "video"]} assets={creative} onChange={setCreative} upload={uploadAsset} />
      </div>
      <div className="card stack">
        <h3>3. Budget and goals</h3>
        <label className="field"><span>Total budget (USD)</span><input inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="10,000" /></label>
        <label className="field"><span>Goal</span>
          <select value={goal} onChange={(e) => setGoal(e.target.value as GoalType)}>
            <option value="clickouts">Retailer click-outs</option>
            <option value="orders">Amazon orders</option>
          </select>
        </label>
        <div className="filters-bar">
          <label className="field"><span>Start date</span><input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="field"><span>End date</span><input type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
      </div>
      {errors.length > 0 && <ul className="error" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="actions"><button className="Button-uic">Draft a plan</button></div>
    </form>
  );
}
