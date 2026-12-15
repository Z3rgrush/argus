import { useState } from "react";
import type { CampaignStatus } from "../../types";
import { shortDate } from "../../lib/format";
import { LaunchStatusTimeline } from "./LaunchStatusTimeline";
import { PlatformBadge } from "../account/PlatformBadge";

interface Props {
  status: CampaignStatus;
  startDate: string;
  adAccountConnected: boolean;
  onLaunch: () => void;
}

/** The Launch step: available once a plan is approved and an ad account is connected, and can be pressed any time. */
export function LaunchPanel({ status, startDate, adAccountConnected, onLaunch }: Props) {
  const [confirming, setConfirming] = useState(false);
  const approved = status === "approved";
  const reason = !approved
    ? status === "draft" ? "Approve the plan first." : null
    : !adAccountConnected ? "Connect an ad account first." : null;

  return (
    <section className="card stack" aria-label="Launch">
      <div className="inline">
        <h3>Launch</h3>
        <PlatformBadge platform="meta" />
      </div>
      <LaunchStatusTimeline status={status} />
      {status === "scheduled" && <p>Launched. It goes live on <strong>{shortDate(startDate)}</strong>.</p>}
      {status === "live" && <p>This campaign is live.</p>}
      {status === "completed" && <p className="muted">This campaign has finished.</p>}
      {(status === "draft" || approved) && (
        <>
          <p className="muted">You can press Launch at any time. The campaign goes live on its start date, {shortDate(startDate)}.</p>
          {!confirming ? (
            <div className="actions">
              <button className="Button-uic" disabled={reason !== null} onClick={() => setConfirming(true)}>Launch</button>
              {reason && <small className="muted">{reason}</small>}
            </div>
          ) : (
            <div className="InfoBar-uic InfoBar-uic--plain stack" role="alertdialog" aria-label="Confirm launch">
              <p>Schedule this campaign to go live on {shortDate(startDate)}?</p>
              <div className="actions">
                <button className="Button-uic" onClick={() => { setConfirming(false); onLaunch(); }}>Yes, launch</button>
                <button className="Button-uic Button-uic--outlined" onClick={() => setConfirming(false)}>Not yet</button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
