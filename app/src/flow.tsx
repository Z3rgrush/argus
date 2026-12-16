import { createContext, useContext, useState } from "react";
import { SAMPLE_PLAN, SAMPLE_TITLES } from "./mock/data";
import type { CampaignStatus, Plan } from "./types";
import type { MetaLaunchRequest } from "../server/meta/types";

/** The campaign details a launch needs besides the plan. */
export type LaunchCampaign = MetaLaunchRequest["campaign"];

export const SAMPLE_CAMPAIGN: LaunchCampaign = {
  isbn: SAMPLE_TITLES[0].isbn,
  title: SAMPLE_TITLES[0].title.replace("[Sample] ", ""),
  goal: "clickouts",
  startDate: "2027-02-09",
  endDate: "2027-03-09",
};

/** What the steps share: the plan being edited, the chosen ad account, and where the campaign is. */
export interface Flow {
  plan: Plan;
  setPlan: (p: Plan) => void;
  accountId: string | null;
  setAccountId: (id: string | null) => void;
  status: CampaignStatus;
  setStatus: (s: CampaignStatus) => void;
  campaign: LaunchCampaign;
  setCampaign: (c: LaunchCampaign) => void;
  startDate: string;
}

const FlowContext = createContext<Flow | null>(null);

export function FlowProvider({ children, initial }: { children: React.ReactNode; initial?: Partial<Pick<Flow, "accountId" | "status">> }) {
  const [plan, setPlan] = useState<Plan>(SAMPLE_PLAN);
  const [accountId, setAccountId] = useState<string | null>(initial?.accountId ?? null);
  const [status, setStatus] = useState<CampaignStatus>(initial?.status ?? "draft");
  const [campaign, setCampaign] = useState<LaunchCampaign>(SAMPLE_CAMPAIGN);
  return <FlowContext.Provider value={{ plan, setPlan, accountId, setAccountId, status, setStatus, campaign, setCampaign, startDate: campaign.startDate }}>{children}</FlowContext.Provider>;
}

export function useFlow(): Flow {
  const f = useContext(FlowContext);
  if (!f) throw new Error("useFlow must be used inside FlowProvider");
  return f;
}
