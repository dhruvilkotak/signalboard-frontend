import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ prices: {}, asked: [] }));
vi.mock("../quotes/usePrices", () => ({ usePrices: (syms) => { st.asked.push(syms); return { prices: st.prices }; } }));

import { useLiveTotal } from "./useLiveTotal";

const overview = {
  summary: { available_cash: 1000, total_value: 3000 },
  manual: { positions: [{ symbol: "NVDA", shares: 10, current_price: 150, current_value: 1500 }] },
  strategies: { a: { allocation: { cash_in_strategy: 500 }, positions: [] } },
};

describe("useLiveTotal (header total)", () => {
  it("re-prices holdings with live quotes; cash from the latest summary", () => {
    st.prices = { NVDA: { price: 160 } };
    const { result } = renderHook(() => useLiveTotal(overview, { ...overview.summary, available_cash: 1200 }));
    expect(result.current.total_value).toBe(1200 + 1600 + 500);
    expect(result.current.available_cash).toBe(1200);
    expect(st.asked.at(-1)).toEqual(["NVDA"]);
  });

  it("no quotes yet: server values; no overview: the summary as is; disabled: no quote fetching", () => {
    st.prices = {};
    expect(renderHook(() => useLiveTotal(overview, overview.summary)).result.current.total_value).toBe(3000);
    expect(renderHook(() => useLiveTotal(null, { total_value: 42 })).result.current.total_value).toBe(42);
    renderHook(() => useLiveTotal(overview, overview.summary, { enabled: false }));
    expect(st.asked.at(-1)).toEqual([]);
    expect(renderHook(() => useLiveTotal(overview, null)).result.current).toBeNull();
  });
});
