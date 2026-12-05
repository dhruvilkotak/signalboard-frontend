import { describe, expect, it } from "vitest";
import { dailyPnl, filterTrades, parseBuyPrice, toCSV, tradeStats, triggerLabel } from "./tradeHistory";

const T = [
  { action: "BUY", symbol: "ORCL", trigger: "manual", timestamp: "2026-12-01T15:00:00Z", total: 1000 },
  { action: "SELL", symbol: "ORCL", trigger: "manual", pnl: 50, timestamp: "2026-12-02T15:00:00Z" },
  { action: "SELL", symbol: "NVDA", trigger: "trailing_stop", pnl: -20, timestamp: "2026-12-02T18:00:00Z" },
  { action: "SELL", symbol: "TSLA", trigger: "auto", pnl: 10, timestamp: "2026-12-03T15:00:00Z" },
];

describe("trade history helpers", () => {
  it("filters", () => {
    expect(filterTrades(T, "BUY")).toHaveLength(1);
    expect(filterTrades(T, "SELL")).toHaveLength(3);
    expect(filterTrades(T, "STOP").map((t) => t.symbol)).toEqual(["NVDA"]);
    expect(filterTrades(T, "AUTO").map((t) => t.symbol)).toEqual(["TSLA"]);
    expect(filterTrades(T, "MANUAL")).toHaveLength(2);
    expect(filterTrades(T, "ALL")).toHaveLength(4);
  });

  it("stats over closed trades", () => {
    expect(tradeStats(T)).toEqual({ total: 4, closed: 3, winRate: 67, realized: 40, avg: 13.33 });
    expect(tradeStats([])).toEqual({ total: 0, closed: 0, winRate: 0, realized: 0, avg: 0 });
  });

  it("daily realized P&L, newest first", () => {
    const d = dailyPnl(T);
    expect(d.map((x) => x.pnl)).toEqual([10, 30]);
    expect(d[1].trades).toBe(2);
  });

  it("labels and buy price", () => {
    expect(triggerLabel("hard_stop")).toBe("③ Hard stop-loss");
    expect(triggerLabel(undefined)).toBe("auto");
    expect(parseBuyPrice("Trailing stop hit; bought $85.69 on Nov 2")).toBe(85.69);
    expect(parseBuyPrice(null)).toBeNull();
  });

  it("CSV escapes quotes and line breaks (they used to break the file)", () => {
    const csv = toCSV([{ a: 'He said "sell", now', b: "line1\nline2", c: "plain" }],
      [{ label: "A", get: (r) => r.a }, { label: "B", get: (r) => r.b }, { label: "C", get: (r) => r.c }]);
    expect(csv).toBe('A,B,C\n"He said ""sell"", now","line1\nline2",plain');
  });
});
