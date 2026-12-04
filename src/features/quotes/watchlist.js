// features/quotes/watchlist.js — pure helpers for the watchlist UI.

export const FILTERS = [
  { id: "ALL",   label: "All" },
  { id: "STOCK", label: "Stocks" },
  { id: "ETF",   label: "ETFs" },
];

/** Does a quote pass the All / Stocks / ETFs filter? Unknown type = only in All. */
export function matchesFilter(quote, filter) {
  if (filter === "ALL") return true;
  const type = quote?.type;
  if (filter === "ETF") return type === "ETF";
  if (filter === "STOCK") return type === "EQUITY";
  return true;
}

export const filterSymbols = (symbols, prices, filter) =>
  symbols.filter((s) => matchesFilter(prices[s], filter));

/** { up, down } counts of symbols moving today */
export function breadth(symbols, prices) {
  let up = 0, down = 0;
  for (const s of symbols) {
    const c = prices[s]?.change_pct ?? 0;
    if (c > 0) up += 1; else if (c < 0) down += 1;
  }
  return { up, down };
}
