import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ pf: null, hist: null }));
vi.mock("../../features/portfolio/useOverview", () => ({ useOverview: () => st.pf }));
vi.mock("../../features/portfolio/useTradeHistory", () => ({ useTradeHistory: () => st.hist }));
vi.mock("../../features/quotes/usePrices", () => ({
  usePrices: () => ({ prices: { ORCL: { price: 110, change_amt: 1 } }, status: "live", lastUpdate: new Date(), refresh: vi.fn() }),
}));
vi.mock("./PortfolioChart", () => ({ default: ({ total }) => <p>chart {total}</p> }));
vi.mock("../home/StockScreen", () => ({ default: ({ symbol, onClose }) => <div role="dialog" aria-label={symbol}><button onClick={onClose}>Back</button></div> }));

import PortfolioPage from "./PortfolioPage";

const OV = {
  summary: { total_value: 10660, total_deposited: 10000, available_cash: 2335 },
  manual: { positions: [{ symbol: "ORCL", shares: 10, avg_buy_price: 100, current_price: 108 }] },
  strategies: { momentum: { allocation: { cash_in_strategy: 7225 }, positions: [] } },   // 2335 + ORCL 1100 + 7225
};
const trades = Array.from({ length: 14 }, (_, i) => ({
  action: i % 2 ? "SELL" : "BUY", symbol: `S${i}`, trigger: i === 3 ? "hard_stop" : "manual",
  shares: 1, price: 10, total: 10, pnl: i % 2 ? 5 : null, balance_after: 100,
  timestamp: new Date(Date.UTC(2026, 11, 1 + (i % 5))).toISOString(), reason: "bought $9.00 earlier",
}));

beforeEach(() => {
  st.pf = { overview: OV, loading: false, error: false, reload: vi.fn(async () => {}) };
  st.hist = { trades, loading: false, error: false, reload: vi.fn(async () => {}), hasMore: false, loadMore: vi.fn() };
});

describe("PortfolioPage (phone)", () => {
  it("total, all-time, money split, positions", () => {
    const onUpdate = vi.fn();
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} onPortfolioUpdate={onUpdate} />);
    expect(screen.getByText("chart 10660")).toBeInTheDocument();
    expect(screen.getByText("Deposited $10,000.00 · paper money only")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ORCL, $1,100.00, +$100.00 total return" })).toBeInTheDocument();
    expect(onUpdate).toHaveBeenCalledWith(OV.summary);
  });

  it("position opens the stock; closing reloads portfolio and history", () => {
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^ORCL/ }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "ORCL" })).getByText("Back"));
    expect(st.pf.reload).toHaveBeenCalled();
    expect(st.hist.reload).toHaveBeenCalled();
  });

  it("history: stats, 10 at a time, show more, filters, details", () => {
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} />);
    expect(screen.getByText("Win rate").nextSibling).toHaveTextContent("100%");
    const list = () => within(document.querySelector(".sb-pt__trades")).getAllByRole("button");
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
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(st.hist.loadMore).toHaveBeenCalled();
  });

  it("CSV export", () => {
    const create = vi.fn(() => "blob:x"); const revoke = vi.fn();
    globalThis.URL.createObjectURL = create; globalThis.URL.revokeObjectURL = revoke;
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    expect(create).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
  });

  it("empty states", () => {
    st.pf.overview = { ...OV, manual: { positions: [] } };
    st.hist = { ...st.hist, trades: [] };
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} />);
    expect(screen.getByText(/No positions yet/)).toBeInTheDocument();
    expect(screen.getByText("No trades yet.")).toBeInTheDocument();
  });

  it("load error offers retry", () => {
    st.pf = { overview: null, loading: false, error: true, reload: vi.fn(async () => {}) };
    render(<PortfolioPage watchlist={[]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(st.pf.reload).toHaveBeenCalled();
  });
});
