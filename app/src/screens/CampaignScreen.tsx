import { useState } from "react";
import { CampaignCreateForm } from "../features/campaign-creation/CampaignCreateForm";
import { SEASONS } from "../mock/data";
import type { NewCampaignInput } from "../types";
import { money } from "../lib/format";

export function CampaignScreen() {
  const [made, setMade] = useState<NewCampaignInput | null>(null);
  return (
    <>
      <h1>2A. Campaign creation</h1>
      <p className="muted">Name the campaign, pick the title, describe it or upload a brief, add images and video. One title per campaign for now.</p>
      {made ? (
        <div className="card stack" role="status">
          <h3>Ready for the planner</h3>
          <p><strong>{made.name}</strong> · ISBN {made.isbn} · {money(made.budgetCents)} · {made.assets.length} file(s)</p>
          <div className="actions"><button className="Button-uic Button-uic--outlined" onClick={() => setMade(null)}>Start over</button></div>
        </div>
      ) : <CampaignCreateForm seasons={SEASONS} onSubmit={setMade} />}
    </>
  );
}
