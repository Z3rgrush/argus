import { useState } from "react";
import type { AdAccount, CampaignStatus, Plan } from "../../types";
import { shortDate } from "../../lib/format";
import { planProblems } from "../planner/planRules";
import type { MetaLaunchResult } from "../../../server/meta/types";
import type { ResolvedAudience } from "../../../server/meta/audience";
import { TargetingReview } from "./TargetingReview";
import { LaunchStatusTimeline } from "./LaunchStatusTimeline";
import { PlanSummary } from "./PlanSummary";

interface Props {
  plan: Plan;
  account: AdAccount | null;
  startDate: string;
  status: CampaignStatus;
  /** True while the plan is being sent to Meta. */
  sending?: boolean;
  /** How the Meta ad sets will be targeted, if the server could say. */
  targeting?: { audiences: ResolvedAudience[] | null; loading: boolean };
  /** What the server said the last time we tried. */
  outcome?: MetaLaunchResult | null;
  /** One person signs off, and the campaign is scheduled to go live on its start date. */
  onApproveAndLaunch: () => void;
}

/** Review the plan one last time, then approve and launch. Blocked until the plan has no problems and an account is chosen. */
export function LaunchReview({ plan, account, startDate, status, sending = false, targeting, outcome = null, onApproveAndLaunch }: Props) {
  const [confirming, setConfirming] = useState(false);
  const problems = [...planProblems(plan), ...(account ? [] : ["Choose an ad account in step 1."])];
  const done = status === "scheduled" || status === "live" || status === "completed";

  return (
    <div className="stack">
      <LaunchStatusTimeline status={status} />
      <PlanSummary plan={plan} account={account} startDate={startDate} />
      {targeting && <TargetingReview adSets={plan.adSets.filter((a) => a.platform === "meta")} audiences={targeting.audiences} loading={targeting.loading} />}
      {outcome && <MetaOutcome outcome={outcome} />}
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
              <div className="actions"><button className="Button-uic" disabled={problems.length > 0 || sending} onClick={() => setConfirming(true)}>{sending ? "Sending to Meta…" : "Approve and launch"}</button></div>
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

const TYPE_LABEL = { campaign: "Campaign", adset: "Ad set", creative: "Creative", ad: "Ad" } as const;

/** What happened when the plan went to Meta, in plain words. */
function MetaOutcome({ outcome }: { outcome: MetaLaunchResult }) {
  const dry = outcome.mode === "dry-run";
  return (
    <section className="card stack" aria-label="Meta result">
      {outcome.error ? (
        <p className="error" role="alert">{outcome.error}</p>
      ) : dry ? (
        <p role="status"><strong>Dry run.</strong> Everything checked out, and nothing was sent to Meta. This is what would be created:</p>
      ) : (
        <p className="tone-good" role="status">
          Sent to Meta.{outcome.createdAs === "PAUSED" ? " Everything is paused, so nothing spends until someone turns it on in Ads Manager." : ""}
        </p>
      )}
      {outcome.created.length > 0 && (
        <table className="DataTable-uic">
          <thead><tr><th>Type</th><th>Name</th><th>{dry ? "Test ID" : "Meta ID"}</th></tr></thead>
          <tbody>{outcome.created.map((c) => <tr key={c.id}><td>{TYPE_LABEL[c.type]}</td><td>{c.name}</td><td className="small">{c.id}</td></tr>)}</tbody>
        </table>
      )}
      {outcome.warnings.length > 0 && <ul className="small muted">{outcome.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      {outcome.skipped.length > 0 && <p className="small muted">Left out: {outcome.skipped.join(", ")}.</p>}
    </section>
  );
}
