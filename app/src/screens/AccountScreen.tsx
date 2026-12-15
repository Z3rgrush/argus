import { AdAccountSelect } from "../features/account/AdAccountSelect";
import { useFlow } from "../flow";
import { AD_ACCOUNTS } from "../mock/accounts";

export function AccountScreen() {
  const { accountId, setAccountId } = useFlow();
  return (
    <>
      <h1>2. Account</h1>
      <AdAccountSelect accounts={AD_ACCOUNTS} value={accountId} onChange={setAccountId} />
    </>
  );
}
