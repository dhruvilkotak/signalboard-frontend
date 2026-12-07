// features/quotes/tradingview.js — TradingView embed URLs for a symbol.
// Moved out of LiveDashboard.jsx unchanged, except the exchange lookup.
// Hand-made symbol map
const TV_MAP = {
  SPY:"AMEX:SPY", VOO:"AMEX:VOO", QQQ:"NASDAQ:QQQ", IWM:"AMEX:IWM",
  DIA:"AMEX:DIA", VTI:"AMEX:VTI", ARKK:"NASDAQ:ARKK",
  JEPI:"AMEX:JEPI", JEPQ:"NASDAQ:JEPQ", SCHD:"AMEX:SCHD", SGOV:"AMEX:SGOV",
  MSFT:"NASDAQ:MSFT", AAPL:"NASDAQ:AAPL", NVDA:"NASDAQ:NVDA",
  GOOGL:"NASDAQ:GOOGL", AMZN:"NASDAQ:AMZN", META:"NASDAQ:META",
  TSLA:"NASDAQ:TSLA", HOOD:"NASDAQ:HOOD", AMD:"NASDAQ:AMD",
  INTC:"NASDAQ:INTC", PLTR:"NYSE:PLTR", COIN:"NASDAQ:COIN",
  SOFI:"NASDAQ:SOFI", NFLX:"NASDAQ:NFLX", DIS:"NYSE:DIS",
  JPM:"NYSE:JPM", BAC:"NYSE:BAC", GS:"NYSE:GS", V:"NYSE:V",
  MA:"NYSE:MA", UNH:"NYSE:UNH", JNJ:"NYSE:JNJ", PFE:"NYSE:PFE",
  XOM:"NYSE:XOM", CVX:"NYSE:CVX", WMT:"NYSE:WMT", COST:"NASDAQ:COST",
  SBUX:"NASDAQ:SBUX", NKE:"NYSE:NKE",
  "BTC-USD":"BINANCE:BTCUSDT", "ETH-USD":"BINANCE:ETHUSDT",
  "GC=F":"COMEX:GC1!", "CL=F":"NYMEX:CL1!", "BRK.B":"NYSE:BRK.B",
};
// Exchange from our quote (tv_exchange) wins: it's always current (e.g. PLTR
// moved to NASDAQ). Then the hand-made map (crypto, futures), then NASDAQ.
export const getTVSymbol = (sym, tvExchange) =>
  (tvExchange ? `${tvExchange}:${sym}` : null) || TV_MAP[sym] || `NASDAQ:${sym}`;

export const tvChart = (sym, ex, iv="D", st="1") => `https://www.tradingview.com/widgetembed/?symbol=${encodeURIComponent(getTVSymbol(sym, ex))}&interval=${iv}&symboledit=1&saveimage=1&toolbarbg=0d1117&studies=RSI%40tv-basicstudies%1FMACD%40tv-basicstudies%1FVolume%40tv-basicstudies&theme=dark&style=${st}&timezone=America%2FNew_York&withdateranges=1&showpopupbutton=1&hideideas=1&locale=en`;
export const tvTechnical = (sym, ex) => `https://www.tradingview.com/embed-widget/technical-analysis/?symbol=${encodeURIComponent(getTVSymbol(sym, ex))}&interval=1D&colorTheme=dark&isTransparent=true&locale=en&showIntervalTabs=true`;
export const tvSymInfo = (sym, ex) => `https://www.tradingview.com/embed-widget/symbol-info/?symbol=${encodeURIComponent(getTVSymbol(sym, ex))}&colorTheme=dark&isTransparent=true&locale=en`;
export const tvFinancials = (sym, ex) => `https://www.tradingview.com/embed-widget/financials/?symbol=${encodeURIComponent(getTVSymbol(sym, ex))}&colorTheme=dark&isTransparent=true&displayMode=regular&locale=en`;

// Simple line chart (TradingView "Symbol Overview"): one line, range buttons,
// no indicators. Mint when the stock is up today, red when down.
// TradingView draws its own range buttons ABOVE the chart, so we hide them and
// show ours below. The widget only honours a range listed in dateRanges, so
// we give it exactly one: the chosen range with a bar size that suits it
// ("1w|15" = one week of 15-minute bars).
const UP = "#0fffa3", DOWN = "#f85149";
export const SIMPLE_RANGES = [["1D", "1D"], ["1W", "1W"], ["1M", "1M"], ["3M", "3M"], ["12M", "1Y"], ["60M", "5Y"], ["ALL", "All"]];
const RANGE_BARS = { "1D": "1d|1", "1W": "1w|15", "1M": "1m|60", "3M": "3m|1D", "12M": "12m|1D", "60M": "60m|1W", ALL: "all|1M" };
export const simpleChartConfig = (sym, ex, up = true, range = "1D") => {
  const c = up ? UP : DOWN;
  return {
    symbols: [[sym, `${getTVSymbol(sym, ex)}|1D`]],   // "|1D" as in TradingView's own examples; the range comes from dateRanges
    // chartOnly off + valuesTracking "3" = values in a fixed legend at the top of
    // the chart while dragging (with chartOnly on, only a tooltip under the finger)
    chartOnly: false, width: "100%", height: "100%", autosize: true, locale: "en",
    colorTheme: "dark", isTransparent: true, backgroundColor: "rgba(0,0,0,0)",
    chartType: "area", lineWidth: 2, lineType: 0, lineColor: c,
    topColor: up ? "rgba(15,255,163,0.18)" : "rgba(248,81,73,0.18)", bottomColor: "rgba(0,0,0,0)",
    showVolume: false, showMA: false, hideDateRanges: true, hideMarketStatus: true, hideSymbolLogo: true,
    scalePosition: "no", scaleMode: "Normal", noTimeScale: false, valuesTracking: "3",
    changeMode: "price-and-percent", fontSize: "10", gridLineColor: "rgba(0,0,0,0)",
    dateRanges: [RANGE_BARS[range] ?? RANGE_BARS["1D"]],
  };
};
