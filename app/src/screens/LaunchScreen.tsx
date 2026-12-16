import { useEffect, useState } from "react";
import { LaunchReview } from "../features/launch/LaunchReview";
import { go, useFlow } from "../flow";
import { launchToMeta, previewTargeting } from "../lib/launchApi";
import { AD_ACCOUNTS } from "../mock/accounts";
import type { ResolvedAudience } from "../../server/meta/audience";
import type { MetaLaunchResult } from "../../server/meta/types";

export function LaunchScreen() {
  const { plan, accountId, status, setStatus, campaign } = useFlow();
  const account = AD_ACCOUNTS.find((a) => a.id === accountId) ?? null;
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<MetaLaunchResult | null>(null);

  // Ask the server how each Meta ad set's audience text will be targeted. Redo it when the audiences change.
  const audienceKey = JSON.stringify(plan.adSets.filter((a) => a.platform === "meta").map((a) => a.audience));
  const [targeting, setTargeting] = useState<{ audiences: ResolvedAudience[] | null; loading: boolean }>({ audiences: null, loading: true });
  useEffect(() => {
    let current = true;
    setTargeting((t) => ({ ...t, loading: true }));
    void previewTargeting(JSON.parse(audienceKey)).then((audiences) => { if (current) setTargeting({ audiences, loading: false }); });
    return () => { current = false; };
  }, [audienceKey]);

  const launch = async () => {
    if (!account) return;
    setSending(true);
    const r = await launchToMeta({ accountId: account.id, campaign, plan: { totalCents: plan.totalCents, allocations: plan.allocations, adSets: plan.adSets } });
    setSending(false);
    setOutcome(r);
    // Only a real launch moves the campaign on. Paused objects are created but wait for someone to turn them on.
    if (r.ok && r.mode === "live") setStatus(r.createdAs === "ACTIVE" ? "scheduled" : "approved");
  };

  return (
    <>
      <h1>4. Launch</h1>
      <LaunchReview plan={plan} account={account} startDate={campaign.startDate} status={status} sending={sending} targeting={targeting} outcome={outcome} onApproveAndLaunch={launch} />
      {outcome?.ok && <div className="actions"><button className="Button-uic" onClick={() => go("reporting")}>View reporting</button></div>}
    </>
  );
}
