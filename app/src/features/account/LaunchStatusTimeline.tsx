import type { CampaignStatus } from "../../types";

const STAGES: { key: CampaignStatus; label: string }[] = [
  { key: "draft", label: "Draft plan" },
  { key: "approved", label: "Approved" },
  { key: "scheduled", label: "Scheduled" },
  { key: "live", label: "Live" },
];

/** Where a campaign is on its way from draft to live. */
export function LaunchStatusTimeline({ status }: { status: CampaignStatus }) {
  const at = status === "completed" ? STAGES.length : STAGES.findIndex((s) => s.key === status);
  return (
    <ol className="timeline" aria-label="Campaign progress">
      {STAGES.map((s, i) => (
        <li key={s.key} className={i < at ? "done" : i === at ? "current" : ""} aria-current={i === at ? "step" : undefined}>
          {s.label}
        </li>
      ))}
    </ol>
  );
}
