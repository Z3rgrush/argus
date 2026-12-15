import { LaunchReview } from "../features/launch/LaunchReview";
import { useFlow } from "../flow";
import { AD_ACCOUNTS } from "../mock/accounts";

export function LaunchScreen() {
  const { plan, accountId, status, setStatus, startDate } = useFlow();
  const account = AD_ACCOUNTS.find((a) => a.id === accountId) ?? null;
  return (
    <>
      <h1>4. Launch</h1>
      <LaunchReview plan={plan} account={account} startDate={startDate} status={status} onApproveAndLaunch={() => setStatus("scheduled")} />
    </>
  );
}
