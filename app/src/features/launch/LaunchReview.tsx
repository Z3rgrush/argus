import { useState } from "react";
import type { AdAccount, CampaignStatus, Plan } from "../../types";
import { shortDate } from "../../lib/format";
import { planProblems } from "../planner/planRules";
import { LaunchStatusTimeline } from "./LaunchStatusTimeline";
import { PlanSummary } from "./PlanSummary";

interface Props {
  plan: Plan;
  account: AdAccount | null;
  startDate: string;
  status: CampaignStatus;
  /** One person signs off, and the campaign is scheduled to go live on its start date. */
  onApproveAndLaunch: () => void;
}

/** Review the plan one last time, then approve and launch. Blocked until the plan has no problems and an account is chosen. */
export function LaunchReview({ plan, account, startDate, status, onApproveAndLaunch }: Props) {
  const [confirming, setConfirming] = useState(false);
  const problems = [...planProblems(plan), ...(account ? [] : ["Choose an ad account in step 1."])];
  const done = status !== "draft" && status !== "approved";

  return (
    <div className="stack">
      <LaunchStatusTimeline status={status} />
      <PlanSummary plan={plan} account={account} startDate={startDate} />
      <div className="card stack" aria-label="Approve and launch">
        {done ? (
          <p className="tone-good" role="status">
            {status === "live" ? "Approved and live." : `Approved and launched. It goes live on ${shortDate(startDate)}.`}
          </p>
        ) : (
          <>
            <p className="muted">Spend stays within 2% of the approved budget, above or below. You can launch at any time; it goes live on {shortDate(startDate)}.</p>
            {problems.length > 0 && <ul className="error" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
            {!confirming ? (
              <div className="actions"><button className="Button-uic" disabled={problems.length > 0} onClick={() => setConfirming(true)}>Approve and launch</button></div>
            ) : (
              <div className="InfoBar-uic InfoBar-uic--plain stack" role="alertdialog" aria-label="Confirm approve and launch">
                <p>Approve this plan and schedule it to go live on {shortDate(startDate)}?</p>
                <div className="actions">
                  <button className="Button-uic" onClick={() => { setConfirming(false); onApproveAndLaunch(); }}>Yes, approve and launch</button>
                  <button className="Button-uic Button-uic--outlined" onClick={() => setConfirming(false)}>Not yet</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
