import { useEffect, useState } from "react";
import { CampaignScreen } from "./screens/CampaignScreen";
import { AccountScreen } from "./screens/AccountScreen";
import { LaunchScreen } from "./screens/LaunchScreen";
import { PlannerScreen } from "./screens/PlannerScreen";
import { ReportingScreen } from "./screens/ReportingScreen";
import { TitleScreen } from "./screens/TitleScreen";

/** Screens in the order of the user flow: 1 Title selection, 2 Campaign creation, 3 Account, 4 Planner, 5 Launch, 6 Reporting. */
const SCREENS = [
  { id: "title", label: "1. Title selection", view: TitleScreen },
  { id: "campaign", label: "2. Campaign creation", view: CampaignScreen },
  { id: "account", label: "3. Account", view: AccountScreen },
  { id: "planner", label: "4. Planner", view: PlannerScreen },
  { id: "launch", label: "5. Launch", view: LaunchScreen },
  { id: "reporting", label: "6. Reporting", view: ReportingScreen },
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
      <main className="app-main stack"><View /></main>
      <footer className="app-footer muted">Front-end components on sample data. No real ads, titles or sales.</footer>
    </div>
  );
}
