import { describe, expect, it } from "vitest";
import { tvFinancials, tvSymInfo, tvTechnical } from "./tradingview";

const cfg = (url) => JSON.parse(decodeURIComponent(url.split("#")[1]));

describe("TradingView widget URLs", () => {
  it("put settings in the hash as JSON (dark, transparent, full size)", () => {
    const t = tvTechnical("SPY", "AMEX");
    expect(t.startsWith("https://www.tradingview.com/embed-widget/technical-analysis/?locale=en#")).toBe(true);
    expect(cfg(t)).toMatchObject({ symbol: "AMEX:SPY", colorTheme: "dark", isTransparent: true, width: "100%", height: "100%", interval: "1D", displayMode: "single" });
    expect(cfg(tvFinancials("NVDA"))).toMatchObject({ symbol: "NASDAQ:NVDA", colorTheme: "dark", displayMode: "regular" });
    expect(cfg(tvSymInfo("ORCL", "NYSE"))).toMatchObject({ symbol: "NYSE:ORCL", colorTheme: "dark" });
  });
});
