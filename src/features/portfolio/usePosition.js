// features/portfolio/usePosition.js — your manual (paper) position in one
// symbol, from the portfolio overview. Read-only summary for the stock page;
// buying and selling live in useManualTrading.
import { useOverview } from "./useOverview";

export function usePosition(symbol) {
  const { overview, loading, error, reload } = useOverview({ poll: false });
  const list = overview?.manual?.positions ?? [];
  const position = list.find((p) => p.symbol === symbol.toUpperCase()) ?? null;
  return { position, loading, error, reload };
}

/** Value and profit at a live price (falls back to the server's numbers). */
export function positionStats(position, livePrice) {
  if (!position) return null;
  const price = Number.isFinite(livePrice) ? livePrice : position.current_price;
  const value = price * position.shares;
  const pnl = (price - position.avg_buy_price) * position.shares;
  const pnlPct = position.avg_buy_price ? ((price - position.avg_buy_price) / position.avg_buy_price) * 100 : 0;
  return { shares: position.shares, avg: position.avg_buy_price, value, pnl, pnlPct };
}
