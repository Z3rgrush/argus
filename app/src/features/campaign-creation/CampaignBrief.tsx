import type { AssetMeta } from "../../types";
import { AssetUploader } from "./AssetUploader";

interface Props {
  description: string;
  audience: string;
  brief: AssetMeta[];
  onChange: (next: { description: string; audience: string; brief: AssetMeta[] }) => void;
}

/** Describe the campaign and its ideal audience, or upload a marketing brief instead. */
export function CampaignBrief({ description, audience, brief, onChange }: Props) {
  return (
    <div className="stack">
      <label className="field">
        <span>What is this campaign about?</span>
        <textarea rows={3} value={description} onChange={(e) => onChange({ description: e.target.value, audience, brief })} placeholder="A short summary: what the book is, what makes it special, what you want people to do." />
      </label>
      <label className="field">
        <span>Who is the ideal audience?</span>
        <textarea rows={2} value={audience} onChange={(e) => onChange({ description, brief, audience: e.target.value })} placeholder="For example: readers of cozy mysteries, book-club members." />
      </label>
      <AssetUploader label="Or upload a marketing brief" accept={["brief"]} single assets={brief} onChange={(b) => onChange({ description, audience, brief: b })} />
    </div>
  );
}
