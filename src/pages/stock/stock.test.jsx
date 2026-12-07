import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { timeAgo } from "../../features/news/useNews";
import { positionStats } from "../../features/portfolio/usePosition";

const state = vi.hoisted(() => ({ news: null, holding: null, signalMounts: 0 }));
vi.mock("../../features/news/useNews", async (orig) => ({ ...(await orig()), useNews: () => state.news }));
vi.mock("../../features/portfolio/usePosition", async (orig) => ({ ...(await orig()), usePosition: () => state.holding }));
vi.mock("./signal/SignalScreen", () => ({
  default: ({ symbol }) => { state.signalMounts += 1; return <p>signal panel {symbol} true</p>; },
}));
vi.mock("./trade/PositionScreen", () => ({ default: ({ symbol }) => <p>portfolio panel {symbol}</p> }));

import StockPage from "./StockPage";

const quote = {
  symbol: "ORCL", name: "Oracle Corporation", price: 108.55, change_amt: 1.36, change_pct: 1.27,
  open: 105.65, high: 110.12, low: 104.59, prev_close: 107.19, volume: 17_429_791, mkt_cap: null,
  market_state: "POST", ext_price: 109.0, tv_exchange: "NYSE",
};
const articles = Array.from({ length: 5 }, (_, i) => ({
  id: i, source: "Reuters", headline: `Headline ${i}`, summary: "Summary", url: `https://x/${i}`,
  created_at: new Date(Date.now() - 2 * 3600e3).toISOString(),
}));

describe("StockPage (phone)", () => {
  beforeEach(() => {
    state.news = { articles, loading: false, error: null };
    state.holding = { position: null, loading: false, error: false, reload: vi.fn() };
    state.signalMounts = 0;
  });

  it("shows name, price, today and after-hours change, and the badge", () => {
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    expect(screen.getByText("Oracle Corporation")).toBeInTheDocument();
    expect(screen.getByText("$108.55")).toBeInTheDocument();
    expect(screen.getByText("+$1.36 (+1.27%)")).toBeInTheDocument();
    expect(screen.getByText("+$0.45 (+0.41%)")).toBeInTheDocument();
    expect(screen.getAllByText("After hours").length).toBeGreaterThan(0);
  });

  it("Ask AI opens Chat for this stock (event, no AI call)", () => {
    const got = vi.fn();
    window.addEventListener("sb:ask-ai", (e) => got(e.detail.symbol), { once: true });
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    fireEvent.click(screen.getByRole("button", { name: /Ask AI about ORCL/ }));
    expect(got).toHaveBeenCalledWith("ORCL");
  });

  it("simple chart (TradingView Symbol Overview) with the right exchange; Advanced opens the full chart", () => {
    const { container } = render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    const script = container.querySelector('script[src*="embed-widget-symbol-overview.js"]');
    const cfg = JSON.parse(script.innerHTML);
    expect(cfg.symbols[0][1]).toBe("NYSE:ORCL|1D");
    expect(cfg.dateRanges).toEqual(["1d|1"]);
    expect(cfg).toMatchObject({ chartOnly: false, valuesTracking: "3", colorTheme: "dark", isTransparent: true, chartType: "area", hideDateRanges: true });
    // our range buttons sit below the chart and set the range
    fireEvent.click(within(screen.getByRole("group", { name: "Chart range" })).getByRole("button", { name: "1M" }));
    const cfg2 = JSON.parse(container.querySelector('script[src*="embed-widget-symbol-overview.js"]').innerHTML);
    expect(cfg2.dateRanges).toEqual(["1m|60"]);
    expect(screen.queryByTitle("ORCL chart")).toBeNull();                 // full chart not loaded up front
    fireEvent.click(screen.getByRole("button", { name: /Advanced chart/ }));
    expect(screen.getByRole("dialog", { name: "Advanced chart · ORCL" })).toBeInTheDocument();
    expect(screen.getByTitle("ORCL chart").getAttribute("src")).toContain("NYSE%3AORCL");
  });

  it("shows stats", () => {
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    expect(screen.getByText("Open").nextSibling).toHaveTextContent("$105.65");
    expect(screen.getByText("Volume").nextSibling).toHaveTextContent("17.4M");
  });

  it("never loads the AI Signal panel until you tap it", () => {
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    expect(state.signalMounts).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: /AI Signal/ }));
    expect(screen.getByText("signal panel ORCL true")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "AI Signal · ORCL" })).toBeInTheDocument();
  });

  it("position row: not owned, and Trade opens buy/sell; closing reloads the position", () => {
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    expect(screen.getByText(/You don’t own ORCL/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Trade ORCL" }));
    expect(screen.getByText("portfolio panel ORCL")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(state.holding.reload).toHaveBeenCalled();
  });

  it("position row: owned shows shares, value and profit at the live price", () => {
    state.holding.position = { symbol: "ORCL", shares: 10, avg_buy_price: 100, current_price: 107 };
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    expect(screen.getByText("10 shares · avg $100.00")).toBeInTheDocument();
    expect(screen.getByText("$1,085.50")).toBeInTheDocument();
    expect(screen.getByText("+$85.50 (+8.55%)")).toBeInTheDocument();
  });

  it("news: 3 previews and a link to all", () => {
    render(<StockPage symbol="ORCL" quote={quote} isAdmin={false} />);
    expect(screen.getAllByText(/^Headline/)).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /All 5 articles/ }));
    expect(screen.getAllByText(/^Headline/)).toHaveLength(5 + 3);
  });

  it("loading before the quote arrives", () => {
    render(<StockPage symbol="ORCL" quote={undefined} isAdmin={false} />);
    expect(screen.getByText("ORCL")).toBeInTheDocument();
  });
});

describe("helpers", () => {
  it("positionStats", () => {
    expect(positionStats(null, 1)).toBeNull();
    expect(positionStats({ shares: 2, avg_buy_price: 10, current_price: 11 }, undefined))
      .toEqual({ shares: 2, avg: 10, value: 22, pnl: 2, pnlPct: 10 });
  });

  it("timeAgo", () => {
    const now = Date.parse("2026-12-04T12:00:00Z");
    expect(timeAgo("2026-12-04T11:59:40Z", now)).toBe("just now");
    expect(timeAgo("2026-12-04T11:30:00Z", now)).toBe("30m ago");
    expect(timeAgo("2026-12-04T09:00:00Z", now)).toBe("3h ago");
    expect(timeAgo("", now)).toBe("");
  });
});
