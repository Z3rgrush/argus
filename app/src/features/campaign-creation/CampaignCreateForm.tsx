import { useState } from "react";
import type { AssetMeta, GoalType, NewCampaignInput, TitleInfo } from "../../types";
import { dollarsToCents, money } from "../../lib/format";
import { IsbnSearch } from "../title-selection/IsbnSearch";
import { TitleCard } from "../title-selection/TitleCard";
import { ManualTitleForm } from "../title-selection/ManualTitleForm";
import { searchTitles } from "../../mock/data";
import { AssetUploader } from "./AssetUploader";
import { CampaignBrief } from "./CampaignBrief";

interface Props {
  seasons: { id: string; name: string }[];
  search?: (q: string) => Promise<TitleInfo[]>;
  onSubmit: (input: NewCampaignInput) => void;
}

const MIN_BUDGET_CENTS = 50_000;

/**
 * Create a campaign: name it, find the title, describe it (or attach a brief), add creative, set budget and goal.
 * One title per campaign for now. Multi-title campaigns are an open question in the sheet.
 */
export function CampaignCreateForm({ seasons, search = searchTitles, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [seasonId, setSeasonId] = useState(seasons[0]?.id ?? "");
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
    if (!name.trim()) errs.push("Give the campaign a name.");
    if (!title) errs.push("Choose a title.");
    if (!brief.description.trim() && brief.brief.length === 0) errs.push("Describe the campaign or upload a brief.");
    if (cents === null || cents < MIN_BUDGET_CENTS) errs.push(`Enter a budget of at least ${money(MIN_BUDGET_CENTS)}.`);
    if (!start || !end) errs.push("Choose a start and end date.");
    else if (end < start) errs.push("The end date can’t be before the start date.");
    setErrors(errs);
    if (errs.length || !title || cents === null) return;
    onSubmit({
      name: name.trim(), seasonId, isbn: title.isbn, description: brief.description.trim(), audience: brief.audience.trim(),
      budgetCents: cents, goal, startDate: start, endDate: end, assets: [...brief.brief, ...creative],
    });
  };

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label="Create a campaign">
      <div className="card stack">
        <h3>1. The campaign</h3>
        <label className="field"><span>Campaign name</span><input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Spring launch: The Last Lighthouse Keeper" /></label>
        <label className="field"><span>Season</span>
          <select value={seasonId} onChange={(e) => setSeasonId(e.target.value)}>
            {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <div className="card stack">
        <h3>2. The book</h3>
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
        <h3>3. About the campaign</h3>
        <CampaignBrief {...brief} onChange={setBrief} />
        <AssetUploader label="Images and video" accept={["image", "video"]} assets={creative} onChange={setCreative} />
      </div>
      <div className="card stack">
        <h3>4. Budget and goals</h3>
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
