// features/signals/useSignalHistory.js — past feed-eligible signals for one
// symbol (last ~20 days), newest first.
import { useEffect, useState } from "react";
import { getSignalHistory } from "../../lib/api";
import { newestFirst } from "./feed";

export function useSignalHistory(symbol) {
  const [state, setState] = useState({ history: [], loading: true, error: null });

  useEffect(() => {
    if (!symbol) return undefined;
    let alive = true;
    setState({ history: [], loading: true, error: null });
    getSignalHistory(symbol)
      .then((d) => alive && setState({ history: newestFirst(d?.history || []), loading: false, error: null }))
      .catch((e) => alive && setState({ history: [], loading: false, error: e?.message || "Couldn’t load history" }));
    return () => { alive = false; };
  }, [symbol]);

  return state;
}
