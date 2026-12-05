// features/portfolio/useLiveTotal.js — the header total at live prices, so it
// matches Home. Takes the last overview (positions) and the latest summary
// (cash, server total) and re-prices what you hold with live quotes.
// Quotes are only fetched while the header shows the total.
import { useMemo } from "react";
import { usePrices } from "../quotes/usePrices";
import { heldSymbols, portfolioSummary } from "./summary";

const NONE = [];

export function useLiveTotal(overview, summary, { enabled = true } = {}) {
  const held = enabled && overview ? heldSymbols(overview) : NONE;
  const symbols = useMemo(() => held, [held.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const { prices } = usePrices(symbols);
  if (!summary) return null;
  if (!overview) return summary;
  const live = portfolioSummary({ ...overview, summary }, prices);
  return live ? { ...summary, total_value: live.total } : summary;
}
