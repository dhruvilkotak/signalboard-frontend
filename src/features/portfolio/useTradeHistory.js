// features/portfolio/useTradeHistory.js — your manual trades, newest first.
// Loads 50 (like desktop); "load more" asks the server for 50 more, only when
// the last page came back full (each trade is a Firestore read).
import { useCallback, useEffect, useState } from "react";
import { getManualTrades } from "../../lib/api";

export const HISTORY_PAGE = 50;

export function useTradeHistory() {
  const [limit, setLimit] = useState(HISTORY_PAGE);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async (n) => {
    setLoading(true);
    try {
      const d = await getManualTrades(n);
      setTrades(d?.trades ?? []);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(limit); }, [load, limit]);

  return {
    trades, loading, error,
    reload: () => load(limit),
    hasMore: trades.length >= limit,
    loadMore: () => setLimit((n) => n + HISTORY_PAGE),
  };
}
