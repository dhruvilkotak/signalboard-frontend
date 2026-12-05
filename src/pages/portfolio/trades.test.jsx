import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ hist: null }));
vi.mock("../../features/portfolio/useTradeHistory", () => ({ useTradeHistory: () => st.hist }));

import TradesPage from "./TradesPage";

const trades = Array.from({ length: 14 }, (_, i) => ({
  action: i % 2 ? "SELL" : "BUY", symbol: `S${i}`, trigger: i === 3 ? "hard_stop" : "manual",
  shares: 1, price: 10, total: 10, pnl: i % 2 ? 5 : null, balance_after: 100,
  timestamp: new Date(Date.UTC(2026, 11, 1 + (i % 5))).toISOString(), reason: "bought $9.00 earlier",
}));
const list = () => within(document.querySelector(".sb-pt__trades")).getAllByRole("button");

beforeEach(() => {
  st.hist = { trades, loading: false, error: false, reload: vi.fn(async () => {}), hasMore: false, loadMore: vi.fn() };
});

describe("TradesPage (phone, More → Trades)", () => {
  it("stats, 10 at a time, show more, filters, details", () => {
    render(<TradesPage />);
    expect(screen.getByRole("heading", { name: "Trades" })).toBeInTheDocument();
    expect(screen.getByText("Win rate").nextSibling).toHaveTextContent("100%");
    expect(list()).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(list()).toHaveLength(14);
    fireEvent.click(screen.getByRole("button", { name: "Stops" }));
    expect(list()).toHaveLength(1);
    fireEvent.click(list()[0]);
    const sheet = screen.getByRole("dialog", { name: "Sold S3" });
    expect(within(sheet).getByText("Bought at").nextSibling).toHaveTextContent("$9.00");
    expect(within(sheet).getByText("③ Hard stop-loss")).toBeInTheDocument();
  });

  it("show more asks the server when the loaded page is used up", () => {
    st.hist = { ...st.hist, trades: trades.slice(0, 10), hasMore: true };
    render(<TradesPage />);
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(st.hist.loadMore).toHaveBeenCalled();
  });

  it("CSV export", () => {
    globalThis.URL.createObjectURL = vi.fn(() => "blob:x");
    globalThis.URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<TradesPage />);
    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    expect(click).toHaveBeenCalled();
  });

  it("refresh", () => {
    render(<TradesPage />);
    fireEvent.click(screen.getByRole("button", { name: "Refresh trades" }));
    expect(st.hist.reload).toHaveBeenCalled();
  });

  it("empty, loading and error", () => {
    st.hist = { ...st.hist, trades: [] };
    const { unmount } = render(<TradesPage />);
    expect(screen.getByText(/No trades yet/)).toBeInTheDocument();
    unmount();
    st.hist = { ...st.hist, trades: [], error: true };
    render(<TradesPage />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(st.hist.reload).toHaveBeenCalled();
  });
});
