import { useState } from "react";
import { AdAccountConnect } from "../features/launch-connector/AdAccountConnect";
import { LaunchPanel } from "../features/launch-connector/LaunchPanel";
import { PlatformBadge } from "../features/launch-connector/PlatformBadge";
import { verifyAdAccount } from "../mock/data";
import type { CampaignStatus } from "../types";

export function LaunchScreen() {
  const [connected, setConnected] = useState<string | null>(null);
  const [status, setStatus] = useState<CampaignStatus>("draft");
  return (
    <>
      <h1>1. Launch connector (Meta)</h1>
      <p className="muted">Meta only for this sprint. Try an ID ending in 000 (not shared), 999 (access removed), or anything else like act_1234567890.</p>
      <div className="inline">{(["meta", "google", "tiktok", "amazon"] as const).map((p) => <PlatformBadge key={p} platform={p} />)}</div>
      <AdAccountConnect imprint="Henry Holt" verify={verifyAdAccount} onConnected={setConnected} />
      {connected && <p className="muted">Connected account: {connected}</p>}
      <div className="actions">
        <button className="Button-uic Button-uic--outlined" onClick={() => setStatus("approved")}>Pretend the plan is approved</button>
        <button className="Button-uic Button-uic--outlined" onClick={() => setStatus("draft")}>Reset</button>
      </div>
      <LaunchPanel status={status} startDate="2027-02-09" adAccountConnected={connected !== null} onLaunch={() => setStatus("scheduled")} />
    </>
  );
}
