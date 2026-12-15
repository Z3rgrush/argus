import { createContext, useContext, useState } from "react";
import { SAMPLE_PLAN } from "./mock/data";
import type { CampaignStatus, Plan } from "./types";

/** What the steps share: the plan being edited, the chosen ad account, and where the campaign is. */
export interface Flow {
  plan: Plan;
  setPlan: (p: Plan) => void;
  accountId: string | null;
  setAccountId: (id: string | null) => void;
  status: CampaignStatus;
  setStatus: (s: CampaignStatus) => void;
  startDate: string;
}

const FlowContext = createContext<Flow | null>(null);

export function FlowProvider({ children, initial }: { children: React.ReactNode; initial?: Partial<Pick<Flow, "accountId" | "status">> }) {
  const [plan, setPlan] = useState<Plan>(SAMPLE_PLAN);
  const [accountId, setAccountId] = useState<string | null>(initial?.accountId ?? null);
  const [status, setStatus] = useState<CampaignStatus>(initial?.status ?? "draft");
  return <FlowContext.Provider value={{ plan, setPlan, accountId, setAccountId, status, setStatus, startDate: "2027-02-09" }}>{children}</FlowContext.Provider>;
}

export function useFlow(): Flow {
  const f = useContext(FlowContext);
  if (!f) throw new Error("useFlow must be used inside FlowProvider");
  return f;
}
