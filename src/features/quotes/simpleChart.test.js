import { describe, expect, it } from "vitest";
import { SIMPLE_RANGES, simpleChartConfig } from "./tradingview";

describe("simple chart ranges", () => {
  it("each button gives the widget exactly that one range", () => {
    const got = Object.fromEntries(SIMPLE_RANGES.map(([v, label]) => [label, simpleChartConfig("NVDA", "NASDAQ", true, v).dateRanges]));
    expect(got).toEqual({
      "1D": ["1d|1"], "1W": ["1w|15"], "1M": ["1m|60"], "3M": ["3m|1D"], "1Y": ["12m|1D"], "5Y": ["60m|1W"], All: ["all|1M"],
    });
    expect(simpleChartConfig("NVDA", "NASDAQ", false, "1W").lineColor).toBe("#f85149");
  });
});
