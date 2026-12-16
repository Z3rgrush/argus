import { useEffect, useState } from "react";
import { FlowProvider, useFlow, type StepId } from "./flow";
import { CampaignScreen } from "./screens/CampaignScreen";
import { AccountScreen } from "./screens/AccountScreen";
import { LaunchScreen } from "./screens/LaunchScreen";
import { PlannerScreen } from "./screens/PlannerScreen";
import { ReportingScreen } from "./screens/ReportingScreen";

/** Screens in the order of the user flow: 1 Account, 2 Campaign creation (includes choosing the title), 3 Planner, 4 Launch, 5 Reporting. */
const SCREENS = [
  { id: "account", label: "1. Account", view: AccountScreen },
  { id: "campaign", label: "2. Campaign creation", view: CampaignScreen },
  { id: "planner", label: "3. Planner", view: PlannerScreen },
  { id: "launch", label: "4. Launch", view: LaunchScreen },
  { id: "reporting", label: "5. Reporting", view: ReportingScreen },
] as const;

const fromHash = () => SCREENS.find((s) => s.id === window.location.hash.slice(1)) ?? SCREENS[0];

export default function App() {
  return <FlowProvider><Shell /></FlowProvider>;
}

function Shell() {
  const { accountId, drafted } = useFlow();
  const [requested, setRequested] = useState(fromHash);
  useEffect(() => {
    const on = () => setRequested(fromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  // Each step opens once the one before it is done. Reporting is always open.
  const open: Record<StepId, boolean> = { account: true, campaign: !!accountId, planner: drafted, launch: drafted, reporting: true };
  const fallback: StepId = !accountId ? "account" : "campaign";
  const current = open[requested.id] ? requested : SCREENS.find((s) => s.id === fallback)!;
  const View = current.view;
  const at = SCREENS.findIndex((s) => s.id === current.id);

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="brand"><span className="brand-mark">A</span> ARGUS</span>
        <nav className="app-nav" aria-label="Steps">
          {SCREENS.map((s, i) =>
            open[s.id] ? (
              <a key={s.id} href={`#${s.id}`} className={i < at && s.id !== "reporting" ? "step-done" : undefined} aria-current={s.id === current.id ? "page" : undefined}>{s.label}</a>
            ) : (
              <span key={s.id} className="step-locked" aria-disabled="true">{s.label}</span>
            ),
          )}
        </nav>
      </header>
      <main className="app-main stack"><View /></main>
      <footer className="app-footer muted">Choose an account, create a campaign, review the plan, then launch. Launches are created paused.</footer>
    </div>
  );
}
