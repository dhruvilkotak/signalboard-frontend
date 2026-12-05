import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ admin: false, feed: [], history: [] }));
vi.mock("../../App", () => ({ useAuthContext: () => ({ isAdmin: st.admin }) }));
vi.mock("../../components/signal/PredictionChart", () => ({ default: () => <div>prediction chart</div> }));
vi.mock("../home/StockScreen", () => ({ default: ({ symbol, onClose }) => <div role="dialog" aria-label={`stock ${symbol}`}><button onClick={onClose}>close stock</button></div> }));
vi.mock("../../lib/api", () => ({
  getSignalFeed: vi.fn(async () => ({ signals: st.feed })),
  getSignalHistory: vi.fn(async () => ({ history: st.history })),
  deleteSignalSnapshot: vi.fn(async () => ({})),
  triggerSignalJob: vi.fn(), getSignalJobStatus: vi.fn(async () => ({ job: { status: "idle" } })), resetSignalCache: vi.fn(),
}));

import * as api from "../../lib/api";
import SignalEngineControl from "../../components/admin/SignalEngineControl";
import { feedMood, filterFeed, sessionLabel, timeAgo } from "../../features/signals/feed";
import PhoneSignals from "./PhoneSignals";

const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const NVDA = { symbol: "NVDA", signal: "BUY", confidence: "HIGH", conviction_score: 8, expected_return_pct: 6.2,
  price_at_signal: 150.57, target_price: 159.9, stop_loss: 144, generated_at: ago(2), session: "market_open",
  summary: "Data-center demand is strong.", key_factors: ["AI orders"], bull_case: "Bull text", bear_case: "Bear text",
  snapshot_id: "s1", snapshot_doc_id: "d1" };
const HOOD = { symbol: "HOOD", signal: "SELL", confidence: "HIGH", conviction_score: 8, expected_return_pct: -5.1, generated_at: ago(3) };
const META = { symbol: "META", signal: "BUY", current_signal: "HOLD", signal_changed: true, confidence: "HIGH",
  conviction_score: 7, expected_return_pct: 4.8, generated_at: ago(30) };

const rows = () => within(document.querySelector(".sb-pt__trades")).getAllByRole("button");

beforeEach(() => {
  st.admin = false;
  st.feed = [HOOD, NVDA, META];
  st.history = [{ snapshot_id: "s1", signal: "BUY", confidence: "HIGH", conviction_score: 8, price_at_signal: 150.57, generated_at: NVDA.generated_at },
                { snapshot_id: "s0", signal: "SELL", confidence: "MEDIUM", conviction_score: 5, price_at_signal: 140, generated_at: ago(200) }];
  vi.clearAllMocks();
});

describe("signal feed helpers", () => {
  it("mood, filter by the latest call, labels, ages", () => {
    expect(feedMood([NVDA, HOOD, META])).toEqual({ buys: 1, sells: 1, label: "Neutral" });   // META is now HOLD
    expect(filterFeed([NVDA, HOOD, META], "BUY").map((s) => s.symbol)).toEqual(["NVDA"]);
    expect(filterFeed([NVDA, HOOD], "ALL")).toHaveLength(2);
    expect(sessionLabel("market_open")).toBe("Market open");
    expect(timeAgo(ago(2))).toBe("2h ago");
  });
});

describe("PhoneSignals", () => {
  it("lists newest first with mood, filters, and the 45-day switch refetches", async () => {
    render(<PhoneSignals watchlist={[]} />);
    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(rows()[0]).toHaveTextContent("NVDA");
    expect(rows()[0]).toHaveTextContent("High · 8/10 · 2h ago");
    expect(rows()[0]).toHaveTextContent("+6.20%");
    expect(rows()[2]).toHaveTextContent("now HOLD");
    expect(screen.getByText("Neutral")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sell" }));
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("HOOD");
    fireEvent.click(screen.getByRole("button", { name: "7 days" }));
    await waitFor(() => expect(api.getSignalFeed).toHaveBeenLastCalledWith(true));
    expect(screen.getByRole("button", { name: "45 days" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText(/Run Signal Job/)).toBeNull();    // admin tools moved to More → Admin
  });

  it("tap opens the signal: targets, analysis, history; Open shows the stock; back returns", async () => {
    render(<PhoneSignals watchlist={[]} />);
    await waitFor(() => expect(rows()).toHaveLength(3));
    fireEvent.click(rows()[0]);
    const dlg = screen.getByRole("dialog", { name: "NVDA" });
    expect(within(dlg).getByText("Price then").nextSibling).toHaveTextContent("$150.57");
    expect(within(dlg).getByText("Data-center demand is strong.")).toBeInTheDocument();
    expect(within(dlg).getByText("Bull text")).toBeInTheDocument();
    await waitFor(() => expect(within(dlg).getByText("$140.00")).toBeInTheDocument());
    expect(api.getSignalHistory).toHaveBeenCalledWith("NVDA");
    expect(within(dlg).queryByRole("button", { name: "Delete signal" })).toBeNull();
    fireEvent.click(within(dlg).getByRole("button", { name: "Open NVDA" }));
    expect(screen.getByRole("dialog", { name: "stock NVDA" })).toBeInTheDocument();
    fireEvent.click(screen.getByText("close stock"));
    fireEvent.click(screen.getByRole("button", { name: "Back to signals" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("admins can delete a signal from its screen", async () => {
    st.admin = true;
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<PhoneSignals watchlist={[]} />);
    await waitFor(() => expect(rows()).toHaveLength(3));
    fireEvent.click(rows()[0]);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Delete signal" })); });
    expect(api.deleteSignalSnapshot).toHaveBeenCalledWith("d1");
    expect(rows()).toHaveLength(2);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("empty and error states", async () => {
    st.feed = [];
    const { unmount } = render(<PhoneSignals watchlist={[]} />);
    expect(await screen.findByText(/No high-confidence signals yet/)).toBeInTheDocument();
    unmount();
    api.getSignalFeed.mockRejectedValueOnce(new Error("boom"));
    render(<PhoneSignals watchlist={[]} />);
    expect(await screen.findByText("Couldn’t load signals")).toBeInTheDocument();
  });
});

describe("SignalEngineControl (Admin → Signal Engine)", () => {
  it("has run and reset; refresh only where there is a list", async () => {
    const { unmount } = render(<SignalEngineControl showRefresh={false} />);
    expect(screen.getByText(/Run Signal Job/)).toBeInTheDocument();
    expect(screen.getByText(/Reset Cache/)).toBeInTheDocument();
    expect(screen.queryByText(/Refresh Feed/)).toBeNull();
    unmount();
    render(<SignalEngineControl onDone={vi.fn()} />);
    expect(screen.getByText(/Refresh Feed/)).toBeInTheDocument();
    await waitFor(() => expect(api.getSignalJobStatus).toHaveBeenCalled());
  });
});

describe("desktop Signals (unchanged look, now on the shared hooks)", () => {
  it("renders cards, counts, and the history popup", async () => {
    const { default: Signals } = await import("../Signals");
    render(<Signals watchlist={[]} />);
    expect(await screen.findByText("NVDA")).toBeInTheDocument();
    expect(screen.getByText("1 BUY")).toBeInTheDocument();
    expect(screen.getByText("1 SELL")).toBeInTheDocument();
    fireEvent.click(screen.getAllByText(/History/)[0]);
    await waitFor(() => expect(api.getSignalHistory).toHaveBeenCalled());
  });
});
