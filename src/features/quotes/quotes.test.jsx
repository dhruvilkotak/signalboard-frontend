import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getTVSymbol, tvChart } from "./tradingview";
import { useFlash } from "./useFlash";
import { usePrices } from "./usePrices";
import { breadth, filterSymbols, matchesFilter } from "./watchlist";

describe("watchlist helpers", () => {
  const prices = {
    AAPL: { type: "EQUITY", change_pct: 1.2 },
    SPY: { type: "ETF", change_pct: -0.3 },
    NVDA: { type: "EQUITY", change_pct: 0 },
  };
  const all = ["AAPL", "SPY", "NVDA", "NEW"];

  it("filters stocks and ETFs (the old filter did nothing)", () => {
    expect(filterSymbols(all, prices, "ALL")).toEqual(all);
    expect(filterSymbols(all, prices, "STOCK")).toEqual(["AAPL", "NVDA"]);
    expect(filterSymbols(all, prices, "ETF")).toEqual(["SPY"]);
  });

  it("unknown type (not loaded yet) only shows under All", () => {
    expect(matchesFilter(undefined, "ALL")).toBe(true);
    expect(matchesFilter(undefined, "STOCK")).toBe(false);
  });

  it("counts up and down movers", () => {
    expect(breadth(all, prices)).toEqual({ up: 1, down: 1 });
  });
});

describe("tradingview", () => {
  it("uses the quote's exchange first, then the map, then NASDAQ", () => {
    expect(getTVSymbol("ORCL", "NYSE")).toBe("NYSE:ORCL");
    expect(getTVSymbol("PLTR", "NASDAQ")).toBe("NASDAQ:PLTR"); // map says NYSE (outdated)
    expect(getTVSymbol("BTC-USD")).toBe("BINANCE:BTCUSDT");
    expect(getTVSymbol("ZZZZ")).toBe("NASDAQ:ZZZZ");
    expect(tvChart("ORCL", "NYSE", "D", "1")).toContain("symbol=NYSE%3AORCL");
  });
});

describe("useFlash", () => {
  it("flashes up then down, comparing with the latest value each time", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useFlash(v), { initialProps: { v: 10 } });
    expect(result.current).toBeNull();
    rerender({ v: 11 });
    expect(result.current).toBe("up");
    rerender({ v: 10.5 });   // lower than 11 (the old hook compared with 10 and said "up")
    expect(result.current).toBe("dn");
    act(() => vi.advanceTimersByTime(900));
    expect(result.current).toBeNull();
    vi.useRealTimers();
  });
});

describe("usePrices", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("splits big watchlists into batches of 30 (backend limit)", async () => {
    const syms = Array.from({ length: 45 }, (_, i) => `S${i}`);
    const fetchMock = vi.fn(async (url) => {
      const list = url.split("/batch/")[1].split(",");
      return { ok: true, json: async () => Object.fromEntries(list.map((s) => [s, { symbol: s, price: 1 }])) };
    });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => usePrices(syms));
    await waitFor(() => expect(result.current.status).toBe("live"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0].split("/batch/")[1].split(",")).toHaveLength(30);
    expect(Object.keys(result.current.prices)).toHaveLength(45);
  });

  it("reports an error and keeps going", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 })));
    const { result } = renderHook(() => usePrices(["AAPL"]));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.lastUpdate).toBeNull();
  });
});
