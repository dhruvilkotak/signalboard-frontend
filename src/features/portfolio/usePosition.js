// features/portfolio/usePosition.js — your manual (paper) position in one
// symbol, from /api/portfolio/overview. Read-only summary for the stock page;
// buying and selling stay in PortfolioTab.
import { useCallback, useEffect, useState } from "react";
import { getPortfolioOverview } from "../../lib/api";

export function usePosition(symbol) {
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const overview = await getPortfolioOverview();
      const list = overview?.manual?.positions ?? [];
      setPosition(list.find((p) => p.symbol === symbol.toUpperCase()) ?? null);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => { load(); }, [load]);
  return { position, loading, error, reload: load };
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
