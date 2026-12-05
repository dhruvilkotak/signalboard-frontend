// Desktop history table after moving its helpers to features/portfolio/tradeHistory.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TradeHistoryTab } from "./TradeHistory";

const trades = [
  { action: "BUY", symbol: "ORCL", trigger: "manual", shares: 1, price: 100, total: 100, balance_after: 900, timestamp: "2026-12-01T15:00:00Z" },
  { action: "SELL", symbol: "ORCL", trigger: "hard_stop", shares: 1, price: 90, total: 90, pnl: -10, pnl_pct: -10, balance_after: 990, timestamp: "2026-12-02T15:00:00Z", reason: "bought $100.00" },
];

describe("TradeHistoryTab (desktop)", () => {
  it("stats, filter and rows", () => {
    render(<TradeHistoryTab trades={trades} />);
    expect(screen.getByText("Win Rate")).toBeInTheDocument();
    expect(screen.getByText("2 trades")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "STOP" }));
    expect(screen.getByText("1 trade (filtered by STOP)")).toBeInTheDocument();
    expect(screen.getByText("③ Hard stop-loss")).toBeInTheDocument();
  });
});
