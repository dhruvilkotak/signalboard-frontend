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
// TradingView "embed-widget" pages read their settings from the URL hash as
// JSON (query params are ignored — that's why these showed light and huge).
const TV_WIDGET = "https://www.tradingview.com/embed-widget";
export const tvWidget = (name, config) =>
  `${TV_WIDGET}/${name}/?locale=en#${encodeURIComponent(JSON.stringify({ colorTheme: "dark", isTransparent: true, locale: "en", width: "100%", height: "100%", ...config }))}`;

export const tvTechnical = (sym, ex) =>
  tvWidget("technical-analysis", { symbol: getTVSymbol(sym, ex), interval: "1D", showIntervalTabs: true, displayMode: "single" });
export const tvSymInfo = (sym, ex) => tvWidget("symbol-info", { symbol: getTVSymbol(sym, ex) });
export const tvFinancials = (sym, ex) => tvWidget("financials", { symbol: getTVSymbol(sym, ex), displayMode: "regular" });
