import { useState } from "react";
import { CampaignCreateForm } from "../features/campaign-creation/CampaignCreateForm";
import type { NewCampaignInput } from "../types";
import { useFlow } from "../flow";
import { SAMPLE_TITLES } from "../mock/data";
import { money } from "../lib/format";

export function CampaignScreen() {
  const [made, setMade] = useState<NewCampaignInput | null>(null);
  const { setCampaign } = useFlow();
  const submit = (input: NewCampaignInput) => {
    const t = SAMPLE_TITLES.find((x) => x.isbn === input.isbn);
    setCampaign({ isbn: input.isbn, title: t ? t.title.replace("[Sample] ", "") : `ISBN ${input.isbn}`, goal: input.goal, startDate: input.startDate, endDate: input.endDate });
    setMade(input);
  };
  return (
    <>
      <h1>2. Campaign creation</h1>
      {made ? (
        <div className="card stack" role="status">
          <h3>Ready for the planner</h3>
          <p>ISBN {made.isbn} · {money(made.budgetCents)} · {made.assets.length} file(s)</p>
          <div className="actions"><button className="Button-uic Button-uic--outlined" onClick={() => setMade(null)}>Start over</button></div>
        </div>
      ) : <CampaignCreateForm onSubmit={submit} />}
    </>
  );
}
