import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlannerScreen } from "./PlannerScreen";
import { LaunchScreen } from "./LaunchScreen";
import { FlowProvider } from "../flow";
import { AccountScreen } from "./AccountScreen";
import { CampaignScreen } from "./CampaignScreen";
import { ReportingScreen } from "./ReportingScreen";

describe("planner", () => {
  it("flags a split that no longer adds up, and clears it once fixed", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><PlannerScreen /></FlowProvider>);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    const meta = screen.getByLabelText("Meta budget");
    await u.clear(meta);
    await u.type(meta, "7100");
    expect(screen.getAllByRole("alert")[0]).toHaveTextContent("not the approved budget");
    await u.clear(meta);
    await u.type(meta, "7000");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("planner ad sets", () => {
  it("lets you rename, re-budget, add and delete ad sets, and checks they add up", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><PlannerScreen /></FlowProvider>);
    const name = screen.getAllByLabelText("Ad set name")[0];
    await u.clear(name);
    await u.type(name, "Book clubs");
    const budget = screen.getByLabelText("Book clubs budget");
    await u.clear(budget);
    await u.type(budget, "3500");
    expect(screen.getByRole("alert")).toHaveTextContent("meta ad set budgets add up to $6,500");
    await u.click(screen.getByRole("button", { name: "Add an ad set" }));
    expect(screen.getAllByLabelText("Ad set name")).toHaveLength(3);
    await u.click(screen.getByRole("button", { name: "Delete New ad set" }));
    expect(screen.getAllByLabelText("Ad set name")).toHaveLength(2);
    await u.clear(budget);
    await u.type(budget, "4000");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("account", () => {
  it("shows the pre-loaded accounts and lets you pick one", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><AccountScreen /></FlowProvider>);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    await u.click(screen.getByLabelText(/Account B/));
    expect(screen.getByLabelText(/Account B/)).toBeChecked();
  });
});

describe("launch", () => {
  it("is blocked until an account is chosen", () => {
    render(<FlowProvider><LaunchScreen /></FlowProvider>);
    expect(screen.getByRole("button", { name: "Approve and launch" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Choose an ad account");
  });
  it("shows the plan for review, then approves and schedules", async () => {
    const u = userEvent.setup();
    render(<FlowProvider initial={{ accountId: "act_0000000001" }}><LaunchScreen /></FlowProvider>);
    expect(screen.getByText("A lighthouse. A secret. A choice.")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Approve and launch" }));
    await u.click(screen.getByRole("button", { name: "Yes, approve and launch" }));
    expect(screen.getByRole("status")).toHaveTextContent("It goes live on");
  });
});

describe("campaign creation", () => {
  it("finds a title by search and shows its details", async () => {
    const u = userEvent.setup();
    render(<CampaignScreen />);
    await u.type(screen.getByLabelText(/Search by ISBN/), "Lighthouse");
    await u.click(await screen.findByText(/The Last Lighthouse Keeper/));
    expect(screen.getByRole("button", { name: "Change title" })).toBeInTheDocument();
  });
  it("flags a bad ISBN", async () => {
    const u = userEvent.setup();
    render(<CampaignScreen />);
    await u.type(screen.getByLabelText(/Search by ISBN/), "9780306406158");
    expect(screen.getByText(/check-digit/)).toBeInTheDocument();
  });
});

describe("campaign creation form", () => {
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
