import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ overview: null }));
vi.mock("../../App", () => ({ useAuthContext: () => ({ isAdmin: false }) }));
vi.mock("../../features/quotes/usePrices", () => ({ usePrices: () => ({ prices: { NVDA: { price: 157.12 } } }) }));
vi.mock("../home/StockScreen", () => ({ default: ({ symbol, onClose }) => <div role="dialog" aria-label={`stock ${symbol}`}><button onClick={onClose}>close stock</button></div> }));
vi.mock("../../lib/api", () => ({
  getPortfolioOverview: vi.fn(async () => st.overview),
  getStrategyTrades: vi.fn(async () => ({ trades: [
    { action: "SELL", symbol: "AMD", shares: 2, price: 180, total: 360, pnl: 20, pnl_pct: 5.9, trigger: "trailing_stop", timestamp: "2026-12-02T15:00:00Z" },
    { action: "BUY", symbol: "NVDA", shares: 9.2, price: 148.2, total: 1363, trigger: "signal", timestamp: "2026-11-20T15:00:00Z" },
  ] })),
  getPortfolioTransactions: vi.fn(async () => ({ transactions: [
    { type: "allocate", strategy_key: "aggressive", amount: 3000, timestamp: "2026-11-18T15:00:00Z" },
    { type: "allocate", strategy_key: "balanced", amount: 2000, timestamp: "2026-11-18T15:00:00Z" },
  ] })),
  portfolioAcceptAgreement: vi.fn(async () => ({})),
  portfolioAllocate: vi.fn(async () => ({})),
  portfolioReduce: vi.fn(async () => ({})),
  portfolioPause: vi.fn(async () => ({})),
  portfolioStop: vi.fn(async () => ({ returned: 3238.4, available_cash: 5573.04, positions_closed: 1 })),
}));

import * as api from "../../lib/api";
import { positionView, sortedStrategies, strategiesTotal, strategyStatus } from "../../features/autotrade/strategy";
import PhoneAutoTrade from "./PhoneAutoTrade";

const cfg = (key, label, risk) => ({ key, label, risk_level: risk, description: `${label} description`, position_pct: 0.2,
  min_confidence: "HIGH", stop_loss_default: 8, cash_reserve_pct: 0, universe: ["NVDA", "AMD"] });
const NVDA = { symbol: "NVDA", shares: 9.2, buy_price: 148.2, trailing_high: 160, stop_loss_pct: 5, stop_loss_price: 136, signal_confidence: "HIGH" };
const overview = () => ({
  summary: { agreement_accepted: true, available_cash: 2334.64, total_value: 10660 },
  strategies: {
    conservative: { config: cfg("conservative", "Conservative", "LOW"), allocation: null, positions: [], is_allocated: false },
    balanced: { config: cfg("balanced", "Balanced", "MEDIUM"), positions: [],
      allocation: { allocated: 2000, total_value: 2076, pnl: 76, pnl_pct: 3.8, invested: 0, cash_in_strategy: 2076, is_paused: true } },
    aggressive: { config: cfg("aggressive", "Aggressive", "HIGH"), positions: [NVDA],
      allocation: { allocated: 3000, total_value: 3241, pnl: 241, pnl_pct: 8, invested: 2610, cash_in_strategy: 631, is_paused: false } },
  },
});

beforeEach(() => { st.overview = overview(); vi.clearAllMocks(); });

describe("auto-trade helpers", () => {
  it("status, order, totals, sell levels", () => {
    const s = overview().strategies;
    expect(strategyStatus(s.aggressive)).toBe("running");
    expect(strategyStatus(s.balanced)).toBe("paused");
    expect(strategyStatus(s.conservative)).toBe("off");
    expect(sortedStrategies(s).map(([k]) => k)).toEqual(["aggressive", "balanced", "conservative"]);
    expect(strategiesTotal(s)).toMatchObject({ value: 5317, allocated: 5000, pnl: 317, active: 2 });
    const v = positionView(NVDA, { NVDA: { price: 157.12 } });
    expect(v.trail).toBe(152);            // 5% under the 160 peak
    expect(v.hard).toBe(136);
    expect(v.sellsBelow).toBe(152);
    expect(v.trigger).toBeNull();
    expect(positionView(NVDA, { NVDA: { price: 150 } }).trigger).toBe("trail");
  });
});

const openStrategy = async (name) => {
  render(<PhoneAutoTrade watchlist={[]} />);
  fireEvent.click(await screen.findByRole("button", { name: `Open ${name}` }));
  return screen.getByRole("dialog", { name: name });
};

describe("PhoneAutoTrade", () => {
  it("lists strategies running first with the total; not started shows Start", async () => {
    render(<PhoneAutoTrade watchlist={[]} />);
    const cards = await screen.findAllByRole("button", { name: /^Open / });
    expect(cards.map((c) => c.getAttribute("aria-label"))).toEqual(["Open Aggressive", "Open Balanced", "Open Conservative"]);
    expect(screen.getByText("$5,317.00")).toBeInTheDocument();
    expect(screen.getByText("Running")).toBeInTheDocument();
    expect(screen.getByText("Paused")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start with funds" }));
    expect(screen.getByRole("dialog", { name: "Start Conservative" })).toBeInTheDocument();
  });

  it("strategy screen: coloured actions, position sheet with sell rules, View opens the stock", async () => {
    const dlg = await openStrategy("Aggressive");
    const bar = within(dlg).getByRole("group", { name: "Strategy actions" });
    expect(within(bar).getAllByRole("button").map((b) => b.textContent)).toEqual(["Add", "Reduce", "Pause", "Stop"]);
    expect(within(bar).getByRole("button", { name: "Stop" })).toHaveClass("sb-at__act--down");
    const row = within(dlg).getByRole("button", { name: /^NVDA/ });
    expect(row).toHaveTextContent("sells below $152.00");
    fireEvent.click(row);
    const sheet = screen.getByRole("dialog", { name: "NVDA in Aggressive" });
    expect(within(sheet).getByText(/5% under the peak/)).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: /View NVDA/ }));
    expect(screen.getByRole("dialog", { name: "stock NVDA" })).toBeInTheDocument();
  });

  it("closed and activity tabs", async () => {
    const dlg = await openStrategy("Aggressive");
    fireEvent.click(within(dlg).getByRole("button", { name: "Closed" }));
    await waitFor(() => expect(within(dlg).getByText("AMD")).toBeInTheDocument());
    expect(within(dlg).queryByText("NVDA")).toBeNull();
    fireEvent.click(within(dlg).getByRole("button", { name: "Activity" }));
    expect(within(dlg).getByText("Started with")).toBeInTheDocument();
    expect(within(dlg).getAllByText("+$3,000.00")).toHaveLength(1);     // other strategy's move not shown
  });

  it("add: quick amount, cash after, confirm calls allocate", async () => {
    const dlg = await openStrategy("Aggressive");
    fireEvent.click(within(dlg).getByRole("button", { name: "Add" }));
    const sheet = screen.getByRole("dialog", { name: "Add to Aggressive" });
    fireEvent.click(within(sheet).getByRole("button", { name: "$500" }));
    expect(within(sheet).getByText("Cash after").nextSibling).toHaveTextContent("$1,834.64");
    await act(async () => { fireEvent.click(within(sheet).getByRole("button", { name: "Add $500.00" })); });
    expect(api.portfolioAllocate).toHaveBeenCalledWith("aggressive", 500);
    expect(screen.queryByRole("dialog", { name: "Add to Aggressive" })).toBeNull();
  });

  it("reduce is capped at idle cash", async () => {
    const dlg = await openStrategy("Aggressive");
    fireEvent.click(within(dlg).getByRole("button", { name: "Reduce" }));
    const sheet = screen.getByRole("dialog", { name: "Reduce Aggressive" });
    fireEvent.change(within(sheet).getByLabelText("Amount to move back"), { target: { value: "700" } });
    expect(within(sheet).getByRole("alert")).toHaveTextContent("Only $631.00 is idle");
    expect(within(sheet).getByRole("button", { name: "Move back $700.00" })).toBeDisabled();
  });

  it("paused strategy shows Resume; confirming resumes", async () => {
    const dlg = await openStrategy("Balanced");
    fireEvent.click(within(dlg).getByRole("button", { name: "Resume" }));
    const sheet = screen.getByRole("dialog", { name: "Resume Balanced?" });
    await act(async () => { fireEvent.click(within(sheet).getByRole("button", { name: "Resume" })); });
    expect(api.portfolioPause).toHaveBeenCalledWith("balanced", false);
  });

  it("stop: confirm, then the result with the real amount and a pick of another strategy", async () => {
    const dlg = await openStrategy("Aggressive");
    fireEvent.click(within(dlg).getByRole("button", { name: "Stop" }));
    const sheet = screen.getByRole("dialog", { name: "Stop Aggressive?" });
    expect(within(sheet).getByText("Moves to cash").nextSibling).toHaveTextContent("≈ $3,241.00");
    await act(async () => { fireEvent.click(within(sheet).getByRole("button", { name: "Stop and sell all" })); });
    expect(api.portfolioStop).toHaveBeenCalledWith("aggressive");
    const done = screen.getByRole("dialog", { name: "Aggressive stopped" });
    expect(done).toHaveTextContent("$3,238.40 moved to your cash");
    expect(done).toHaveTextContent("Cash now $5,573.04");
    expect(screen.queryByRole("dialog", { name: "Aggressive" })).toBeNull();
    fireEvent.click(within(done).getByRole("button", { name: /Conservative/ }));
    expect(screen.getByRole("dialog", { name: "Start Conservative" })).toBeInTheDocument();
  });

  it("asks for the agreement first", async () => {
    st.overview.summary.agreement_accepted = false;
    render(<PhoneAutoTrade watchlist={[]} />);
    expect(await screen.findByText(/Virtual Money Only/)).toBeInTheDocument();
  });
});

describe("desktop Auto-Trader (agreement moved to its own file)", () => {
  it("still renders strategies and the agreement", async () => {
    const { default: Trader } = await import("../Trader");
    st.overview.summary.agreement_accepted = false;
    render(<Trader view="strategies" />);
    expect((await screen.findAllByText(/Virtual Money Only/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Aggressive").length).toBeGreaterThan(0);
  });
});
