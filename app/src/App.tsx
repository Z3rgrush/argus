import { useEffect, useState } from "react";
import { FlowProvider } from "./flow";
import { CampaignScreen } from "./screens/CampaignScreen";
import { AccountScreen } from "./screens/AccountScreen";
import { LaunchScreen } from "./screens/LaunchScreen";
import { PlannerScreen } from "./screens/PlannerScreen";
import { ReportingScreen } from "./screens/ReportingScreen";

/** Screens in the order of the user flow: 1 Campaign creation (includes choosing the title), 2 Account, 3 Planner, 4 Launch, 5 Reporting. */
const SCREENS = [
  { id: "campaign", label: "1. Campaign creation", view: CampaignScreen },
  { id: "account", label: "2. Account", view: AccountScreen },
  { id: "planner", label: "3. Planner", view: PlannerScreen },
  { id: "launch", label: "4. Launch", view: LaunchScreen },
  { id: "reporting", label: "5. Reporting", view: ReportingScreen },
] as const;

const fromHash = () => SCREENS.find((s) => s.id === window.location.hash.slice(1)) ?? SCREENS[0];

export default function App() {
  const [current, setCurrent] = useState(fromHash);
  useEffect(() => {
    const on = () => setCurrent(fromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const View = current.view;
  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="brand"><span className="brand-mark">A</span> ARGUS</span>
        <nav className="app-nav" aria-label="Sprint components">
          {SCREENS.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={s.id === current.id ? "page" : undefined}>{s.label}</a>
          ))}
        </nav>
      </header>
      <main className="app-main stack"><FlowProvider><View /></FlowProvider></main>
      <footer className="app-footer muted">Front-end components on sample data. No real ads, titles or sales.</footer>
    </div>
  );
}
