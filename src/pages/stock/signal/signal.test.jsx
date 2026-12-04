import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const hook = vi.hoisted(() => ({ current: null }));
vi.mock("../../../features/signals/useOnDemandSignal", () => ({ useOnDemandSignal: () => hook.current }));
vi.mock("../../../components/signal/PredictionChart", () => ({ default: () => <div>prediction chart</div> }));
vi.mock("../../../lib/api", () => ({ PAYWALL_EVENT: "sb:paywall" }));

import SignalScreen from "./SignalScreen";

const base = { signal: null, loading: false, error: null, gate: null, confirm: vi.fn(), recheck: vi.fn(),
               forcing: false, forceMsg: null, forceRegenerate: vi.fn() };
const set = (over) => { hook.current = { ...base, confirm: vi.fn(), recheck: vi.fn(), forceRegenerate: vi.fn(), ...over }; };
const renderIt = (props = {}) => render(<SignalScreen symbol="ORCL" currentPrice={108.55} isAdmin={false} onCancel={vi.fn()} {...props} />);

const SIGNAL = {
  signal: "BUY", confidence: "HIGH", conviction: "MEDIUM", risk: "LOW", summary: "Cloud demand is strong.",
  target_price: 125, expected_return_pct: 15.2, stop_loss: 98, timeframe: "1-3 months", price_at_signal: 107,
  price_targets: { week1: 110, month1: 118 }, key_factors: ["Cloud growth", "AI capex"],
  bull_case: "Bull text", bear_case: "Bear text",
  sentiment: { sentiment_label: "Bullish", bullish_pct: 70, bearish_pct: 30, message_volume: 120, watchlist_count: 5000 },
  insider_trades: [{ name: "Jane Doe", type: "Sale", role: "CFO", date: "2026-11-20", shares: 1000, price: 105, total_value: 105000 }],
  insider_summary: "Mostly planned sales.",
  generated_at: new Date(Date.now() - 30 * 60e3).toISOString(),
  expires_at: new Date(Date.now() + 5.5 * 3600e3).toISOString(), session: "market",
};

describe("SignalScreen (phone)", () => {
  beforeEach(() => set({}));

  it("checking", () => {
    set({ gate: "checking" });
    renderIt();
    expect(screen.getByRole("status")).toHaveTextContent("Checking ORCL…");
  });

  it("confirm with quota; Generate runs it, Cancel closes", () => {
    set({ gate: { status: "uses_one", quota: { left: 1, limit: 5 } } });
    const onCancel = vi.fn();
    renderIt({ onCancel });
    expect(screen.getByText("1 of 5 free signals left")).toBeInTheDocument();
    expect(screen.getByText("This is your last free signal.")).toBeInTheDocument();
    expect(screen.getByText(/Opening ORCL again today is free/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Generate · uses 1" }));
    expect(hook.current.confirm).toHaveBeenCalledOnce();
  });

  it("unlimited still asks", () => {
    set({ gate: { status: "unlimited", quota: null } });
    renderIt();
    expect(screen.getByText("This runs a new AI analysis for this stock.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    expect(hook.current.confirm).toHaveBeenCalledOnce();
  });

  it("none left opens the paywall", () => {
    set({ gate: { status: "blocked", code: "PAYWALL", quota: { limit: 5 } } });
    const spy = vi.fn();
    window.addEventListener("sb:paywall", spy);
    renderIt();
    expect(screen.getByText("No free signals left")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "See options" }));
    expect(spy).toHaveBeenCalled();
    window.removeEventListener("sb:paywall", spy);
  });

  it("weekly limit explains the reset, no options button", () => {
    set({ gate: { status: "blocked", code: "WEEKLY_LIMIT", quota: { limit: 10, period: "week" } } });
    renderIt();
    expect(screen.getByText("No signals left this week")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "See options" })).toBeNull();
  });

  it("generating", () => {
    set({ loading: true });
    renderIt();
    expect(screen.getByRole("status")).toHaveTextContent("Generating AI signal for ORCL…");
  });

  it("error offers a safe retry (re-check, not generate)", () => {
    set({ error: "timeout" });
    renderIt();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(hook.current.recheck).toHaveBeenCalled();
    expect(hook.current.confirm).not.toHaveBeenCalled();
  });

  it("result shows every part", () => {
    set({ signal: SIGNAL });
    renderIt();
    expect(screen.getByText("BUY")).toBeInTheDocument();
    for (const t of ["HIGH confidence", "MEDIUM conviction", "LOW risk", "Cloud demand is strong.", "$108.55", "$125.00",
                     "+15.20%", "$98.00", "1-3 months", "prediction chart", "Cloud growth", "Bull text", "Bear text",
                     "Bullish", "70% bullish", "Jane Doe", "$105K", "Mostly planned sales."]) {
      expect(screen.getAllByText(t, { exact: false }).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/Generated 30m ago · Market Hours · valid for 5h/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Force regenerate/ })).toBeNull();
  });

  it("admins can force regenerate", () => {
    set({ signal: SIGNAL, forceMsg: { type: "ok", text: "✓ Force regenerated — BUY HIGH" } });
    renderIt({ isAdmin: true });
    fireEvent.click(screen.getByRole("button", { name: "Force regenerate" }));
    expect(hook.current.forceRegenerate).toHaveBeenCalled();
    expect(screen.getByText("✓ Force regenerated — BUY HIGH")).toBeInTheDocument();
  });
});
