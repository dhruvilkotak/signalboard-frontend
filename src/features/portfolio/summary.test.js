import { describe, expect, it } from "vitest";
import { allPositions, heldSymbols, holdings, portfolioSummary } from "./summary";

const overview = {
  summary: { total_value: 10660, total_deposited: 10000, available_cash: 2335, manual_value: 5000, strategy_value: 3325 },
  manual: { positions: [
    { symbol: "ORCL", shares: 10, avg_buy_price: 100, current_price: 108 },
    { symbol: "AAPL", shares: 5, avg_buy_price: 300, current_price: 340 },
  ] },
  strategies: { momentum: { positions: [{ symbol: "NVDA", shares: 2, current_price: 150 }] }, value: { positions: [] } },
};
const prices = {
  ORCL: { price: 110, change_amt: 1.5, change_pct: 1.4, name: "Oracle" },
  AAPL: { price: 340, change_amt: -2, change_pct: -0.6 },
  NVDA: { price: 150, change_amt: 3, change_pct: 2 },
};

describe("portfolio summary", () => {
  it("total, all-time and where money sits", () => {
    const s = portfolioSummary(overview, prices);
    expect(s).toMatchObject({ total: 10660, allTime: 660, cash: 2335, stocks: 5000, auto: 3325 });
    expect(s.allTimePct).toBeCloseTo(6.6);
  });

  it("today = shares × today's move, including Auto-trade holdings", () => {
    const s = portfolioSummary(overview, prices);
    expect(s.today).toBeCloseTo(10 * 1.5 + 5 * -2 + 2 * 3);    // 11
    expect(s.todayPct).toBeCloseTo((11 / (10660 - 11)) * 100);
  });

  it("no quotes yet = no today line", () => {
    expect(portfolioSummary(overview, {}).today).toBeNull();
  });

  it("nothing loaded", () => {
    expect(portfolioSummary(null)).toBeNull();
  });

  it("holdings: your own stocks, biggest first, live value", () => {
    const h = holdings(overview, prices);
    expect(h.map((x) => x.symbol)).toEqual(["AAPL", "ORCL"]);
    expect(h[1]).toMatchObject({ value: 1100, changePct: 1.4, name: "Oracle" });
  });

  it("symbols to fetch include Auto-trade holdings", () => {
    expect(heldSymbols(overview).sort()).toEqual(["AAPL", "NVDA", "ORCL"]);
    expect(allPositions(overview).filter((p) => p.source === "auto")).toHaveLength(1);
  });
});
