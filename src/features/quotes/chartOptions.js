// features/quotes/chartOptions.js — TradingView chart choices, shared by the
// desktop panel and the phone stock page.
export const INTERVALS = [
  ["1", "1m"], ["5", "5m"], ["15", "15m"], ["60", "1H"], ["D", "1D"], ["W", "1W"], ["M", "1M"],
];
export const CHART_STYLES = [
  ["1", "🕯️", "Candles"], ["3", "📈", "Line"], ["8", "📊", "Bars"],
];

/** "Pre-market" | "After hours" | "Closed" | null (regular hours) */
export function marketLabel(state) {
  if (!state || state === "REGULAR") return null;
  return state === "PRE" ? "Pre-market" : state === "POST" ? "After hours" : "Closed";
}
