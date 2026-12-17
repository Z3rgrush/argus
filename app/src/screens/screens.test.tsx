import App from "../App";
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
    expect(screen.getAllByRole("radio")).toHaveLength(1);
    await u.click(screen.getByLabelText(/Macmillan Meta ad account/));
    expect(screen.getByLabelText(/Macmillan Meta ad account/)).toBeChecked();
  });
});

describe("launch", () => {
  it("is blocked until an account is chosen", () => {
    render(<FlowProvider><LaunchScreen /></FlowProvider>);
    expect(screen.getByRole("button", { name: "Approve and launch" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Choose an ad account");
  });
  it("shows the plan for review, then approves and sends it to Meta", async () => {
    const u = userEvent.setup();
    const live = { ok: true, mode: "live", createdAs: "ACTIVE", created: [{ type: "campaign", name: "C", id: "1" }], warnings: [], skipped: [] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(live))));
    render(<FlowProvider initial={{ accountId: "act_2693505334420213" }}><LaunchScreen /></FlowProvider>);
    expect(screen.getByText("A lighthouse. A secret. A choice.")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Approve and launch" }));
    await u.click(screen.getByRole("button", { name: "Yes, approve and launch" }));
    expect(await screen.findByText("Sent to Meta.")).toBeInTheDocument();
    expect(screen.getByText(/It goes live on/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
  it("tells you plainly when the server isn't running", async () => {
    const u = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fail"); }));
    render(<FlowProvider initial={{ accountId: "act_2693505334420213" }}><LaunchScreen /></FlowProvider>);
    await u.click(screen.getByRole("button", { name: "Approve and launch" }));
    await u.click(screen.getByRole("button", { name: "Yes, approve and launch" }));
    expect(await screen.findByText(/npm run server/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});

describe("campaign creation", () => {
  it("finds a title by search and shows its details", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><CampaignScreen /></FlowProvider>);
    await u.type(screen.getByLabelText(/Search by ISBN/), "Speak to Me");
    // The same book can appear once per format (hardcover, paperback, ...).
    await u.click((await screen.findAllByText(/Speak to Me of Home/))[0]);
    expect(screen.getByRole("button", { name: "Change title" })).toBeInTheDocument();
  });
  it("flags a bad ISBN", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><CampaignScreen /></FlowProvider>);
    await u.type(screen.getByLabelText(/Search by ISBN/), "9780306406158");
    expect(screen.getByText(/check-digit/)).toBeInTheDocument();
  });
});

describe("campaign creation uploads", () => {
  it("sends an added image to the server and shows it was uploaded", async () => {
    const u = userEvent.setup();
    const asset = { kind: "image", id: "H1", url: "https://scontent/x.png", name: "cover.png", dryRun: false };
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: true, mode: "live", asset })));
    vi.stubGlobal("fetch", f);
    render(<FlowProvider initial={{ accountId: "act_2693505334420213" }}><CampaignScreen /></FlowProvider>);
    await u.upload(screen.getByLabelText(/Images and video/), new File([new Uint8Array(10)], "cover.png", { type: "image/png" }));
    expect(await screen.findByText("Uploaded to Meta")).toBeInTheDocument();
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/meta/upload");
    expect((init.headers as Record<string, string>)["X-Account-Id"]).toBe("act_2693505334420213");
    vi.unstubAllGlobals();
  });
  it("says to choose an account first when none is chosen", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><CampaignScreen /></FlowProvider>);
    await u.upload(screen.getByLabelText(/Images and video/), new File([new Uint8Array(10)], "cover.png", { type: "image/png" }));
    expect(await screen.findByText("Choose an ad account in step 1 first.")).toBeInTheDocument();
  });
});

describe("campaign creation form", () => {
  it("lists what is missing", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><CampaignScreen /></FlowProvider>);
    await u.click(screen.getByRole("button", { name: "Draft a plan" }));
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

describe("launch targeting preview", () => {
  it("shows how each audience will be targeted on Meta", async () => {
    const aud = { ageMin: 28, ageMax: 64, genders: [], interests: [{ id: "1", name: "Book club", source: "match" }, { id: "2", name: "Oprah's Book Club", source: "related" }], unmatched: [], notes: [], warnings: [] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ audiences: [aud, aud] }))));
    render(<FlowProvider><LaunchScreen /></FlowProvider>);
    expect(await screen.findAllByText("28–64")).toHaveLength(2);
    expect(screen.getAllByText("Oprah's Book Club (related)")).toHaveLength(2);
    vi.unstubAllGlobals();
  });
});

describe("the flow", () => {
  beforeEach(() => { window.location.hash = ""; });

  it("shows Create campaign only once an account is chosen, and it opens step 2", async () => {
    const u = userEvent.setup();
    render(<App />);
    expect(screen.queryByRole("button", { name: "Create campaign" })).not.toBeInTheDocument();
    await u.click(screen.getByLabelText(/Macmillan Meta ad account/));
    await u.click(screen.getByRole("button", { name: "Create campaign" }));
    expect(await screen.findByRole("heading", { name: "2. Campaign creation" })).toBeInTheDocument();
  });

  it("keeps later steps closed until the ones before them are done", async () => {
    const u = userEvent.setup();
    render(<App />);
    const steps = screen.getByRole("navigation", { name: "Steps" });
    expect(steps.querySelectorAll("a")).toHaveLength(2); // Account and Reporting
    expect(screen.getByText("3. Planner")).toHaveAttribute("aria-disabled", "true");
    window.location.hash = "launch"; // going straight to a closed step lands back on step 1
    expect(await screen.findByRole("heading", { name: "1. Account" })).toBeInTheDocument();
    await u.click(screen.getByLabelText(/Macmillan Meta ad account/));
    expect(screen.getByRole("link", { name: "2. Campaign creation" })).toBeInTheDocument();
    expect(screen.getByText("3. Planner")).toHaveAttribute("aria-disabled", "true");
  });

  it("moves from the planner to launch with a button, blocked while the plan has problems", async () => {
    const u = userEvent.setup();
    render(<FlowProvider><PlannerScreen /></FlowProvider>);
    const next = screen.getByRole("button", { name: "Continue to launch" });
    expect(next).toBeEnabled();
    const meta = screen.getByLabelText("Meta budget");
    await u.clear(meta);
    await u.type(meta, "7100");
    expect(next).toBeDisabled();
  });
});
