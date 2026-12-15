import { useEffect, useState } from "react";
import { CampaignScreen } from "./screens/CampaignScreen";
import { LaunchScreen } from "./screens/LaunchScreen";
import { PlannerScreen } from "./screens/PlannerScreen";
import { ReportingScreen } from "./screens/ReportingScreen";
import { TitleScreen } from "./screens/TitleScreen";

/** Innovation sprint build order from the component sheet: 1 Launch connector, 2 Title selection, 3 Campaign creation, 4 Planner, 5 Reporting. */
const SCREENS = [
  { id: "launch", label: "1. Launch connector", view: LaunchScreen },
  { id: "title", label: "2. Title selection", view: TitleScreen },
  { id: "campaign", label: "3. Campaign creation", view: CampaignScreen },
  { id: "planner", label: "4. Planner", view: PlannerScreen },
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
      <main className="app-main stack"><View /></main>
      <footer className="app-footer muted">Front-end components on sample data. No real ads, titles or sales.</footer>
    </div>
  );
}
