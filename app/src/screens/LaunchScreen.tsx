import { useState } from "react";
import { AdAccountSelect } from "../features/account/AdAccountSelect";
import { LaunchPanel } from "../features/account/LaunchPanel";
import { PlatformBadge } from "../features/account/PlatformBadge";
import { AD_ACCOUNTS } from "../mock/accounts";
import type { CampaignStatus } from "../types";

export function LaunchScreen() {
  const [account, setAccount] = useState<string | null>(null);
  const [status, setStatus] = useState<CampaignStatus>("draft");
  return (
    <>
      <h1>3. Account</h1>
      <div className="inline">{(["meta", "google", "tiktok", "amazon"] as const).map((p) => <PlatformBadge key={p} platform={p} />)}</div>
      <AdAccountSelect accounts={AD_ACCOUNTS} value={account} onChange={setAccount} />
      <div className="actions">
        <button className="Button-uic Button-uic--outlined" onClick={() => setStatus("approved")}>Pretend the plan is approved</button>
        <button className="Button-uic Button-uic--outlined" onClick={() => setStatus("draft")}>Reset</button>
      </div>
      <LaunchPanel status={status} startDate="2027-02-09" adAccountConnected={account !== null} onLaunch={() => setStatus("scheduled")} />
    </>
  );
}
