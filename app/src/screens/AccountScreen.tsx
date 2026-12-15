import { useState } from "react";
import { AdAccountSelect } from "../features/account/AdAccountSelect";
import { PlatformBadge } from "../features/account/PlatformBadge";
import { AD_ACCOUNTS } from "../mock/accounts";

export function AccountScreen() {
  const [account, setAccount] = useState<string | null>(null);
  return (
    <>
      <h1>3. Account</h1>
      <div className="inline">{(["meta", "google", "tiktok", "amazon"] as const).map((p) => <PlatformBadge key={p} platform={p} />)}</div>
      <AdAccountSelect accounts={AD_ACCOUNTS} value={account} onChange={setAccount} />
    </>
  );
}
