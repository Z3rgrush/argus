import { useState } from "react";
import { LaunchPanel } from "../features/launch/LaunchPanel";
import type { CampaignStatus } from "../types";

export function LaunchScreen() {
  const [status, setStatus] = useState<CampaignStatus>("draft");
  return (
    <>
      <h1>5. Launch</h1>
      <div className="actions">
        <button className="Button-uic Button-uic--outlined" onClick={() => setStatus("approved")}>Pretend the plan is approved</button>
        <button className="Button-uic Button-uic--outlined" onClick={() => setStatus("draft")}>Reset</button>
      </div>
      <LaunchPanel status={status} startDate="2027-02-09" adAccountConnected onLaunch={() => setStatus("scheduled")} />
    </>
  );
}
