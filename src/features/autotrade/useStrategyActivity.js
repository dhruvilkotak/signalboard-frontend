// features/autotrade/useStrategyActivity.js — one strategy's trades and the
// wallet moves for it, loaded when its screen opens.
import { useCallback, useEffect, useState } from "react";
import { getPortfolioTransactions, getStrategyTrades } from "../../lib/api";

export function useStrategyActivity(sk) {
  const [state, setState] = useState({ trades: [], moves: [], loading: true, error: false });

  const load = useCallback(async () => {
    if (!sk) return;
    setState((s) => ({ ...s, loading: true }));
    try {
      const [t, m] = await Promise.all([getStrategyTrades(sk), getPortfolioTransactions()]);
      setState({
        trades: t?.trades ?? [],
        moves: (m?.transactions ?? []).filter((x) => x.strategy_key === sk),
        loading: false, error: false,
      });
    } catch {
      setState((s) => ({ ...s, loading: false, error: true }));
    }
  }, [sk]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
