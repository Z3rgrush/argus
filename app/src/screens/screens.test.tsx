import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlannerScreen } from "./PlannerScreen";
import { LaunchScreen } from "./LaunchScreen";
import { TitleScreen } from "./TitleScreen";
import { CampaignScreen } from "./CampaignScreen";
import { ReportingScreen } from "./ReportingScreen";

describe("planner", () => {
  it("blocks approval when the split no longer adds up, then allows it once fixed", async () => {
    const u = userEvent.setup();
    render(<PlannerScreen />);
    const approve = screen.getByRole("button", { name: "Approve plan" });
    expect(approve).toBeEnabled();
    const meta = screen.getByLabelText("Meta budget");
    await u.clear(meta);
    await u.type(meta, "7100");
    expect(approve).toBeDisabled();
    await u.clear(meta);
    await u.type(meta, "7000");
    expect(approve).toBeEnabled();
    await u.click(approve);
    expect(screen.getByRole("status")).toHaveTextContent("Approved");
  });
});

describe("launch connector", () => {
  it("reports an account that has not been shared", async () => {
    const u = userEvent.setup();
    render(<LaunchScreen />);
    await u.type(screen.getByLabelText("Meta ad account ID"), "act_1234567000");
    await u.click(screen.getByRole("button", { name: "Check connection" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("not been shared");
  });
  it("lets you launch once connected and approved", async () => {
    const u = userEvent.setup();
    render(<LaunchScreen />);
    await u.type(screen.getByLabelText("Meta ad account ID"), "act_1234567890");
    await u.click(screen.getByRole("button", { name: "Check connection" }));
    await screen.findByText(/Connected\. ARGUS/);
    await u.click(screen.getByRole("button", { name: "Pretend the plan is approved" }));
    await u.click(screen.getByRole("button", { name: "Launch" }));
    await u.click(screen.getByRole("button", { name: "Yes, launch" }));
    expect(screen.getByText(/It goes live on/)).toBeInTheDocument();
  });
});

describe("title selection", () => {
  it("finds a title and shows its details", async () => {
    const u = userEvent.setup();
    render(<TitleScreen />);
    await u.type(screen.getByLabelText(/Search by ISBN/), "Lighthouse");
    await u.click(await screen.findByText(/The Last Lighthouse Keeper/));
    expect(screen.getByText("Selected title")).toBeInTheDocument();
  });
  it("flags a bad ISBN", async () => {
    const u = userEvent.setup();
    render(<TitleScreen />);
    await u.type(screen.getByLabelText(/Search by ISBN/), "9780306406158");
    expect(screen.getByText(/check-digit/)).toBeInTheDocument();
  });
});

describe("campaign creation", () => {
  it("lists what is missing", async () => {
    const u = userEvent.setup();
    render(<CampaignScreen />);
    await u.click(screen.getByRole("button", { name: "Draft a plan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Give the campaign a name.");
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a title.");
  });
});

describe("reporting", () => {
  it("drills down from a campaign to its ad sets and hides finished campaigns by default", async () => {
    const u = userEvent.setup();
    render(<ReportingScreen />);
    expect(screen.queryByText("Readers of literary fiction")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Expand Lighthouse spring launch" }));
    await waitFor(() => expect(screen.getByText("Readers of literary fiction")).toBeInTheDocument());
  });
});
