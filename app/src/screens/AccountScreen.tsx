import { AdAccountSelect } from "../features/account/AdAccountSelect";
import { go, useFlow } from "../flow";
import { AD_ACCOUNTS } from "../mock/accounts";

export function AccountScreen() {
  const { accountId, setAccountId } = useFlow();
  return (
    <>
      <h1>1. Account</h1>
      <AdAccountSelect accounts={AD_ACCOUNTS} value={accountId} onChange={setAccountId} />
      {accountId && <div className="actions"><button className="Button-uic" onClick={() => go("campaign")}>Create campaign</button></div>}
    </>
  );
}
