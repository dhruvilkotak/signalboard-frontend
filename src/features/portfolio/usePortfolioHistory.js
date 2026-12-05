// features/portfolio/usePortfolioHistory.js — daily account values for a
// range. Each range is fetched once per visit (switching back is free).
import { useEffect, useRef, useState } from "react";
import { getPortfolioHistory } from "../../lib/api";

export function usePortfolioHistory(range) {
  const cache = useRef(new Map());
  const [state, setState] = useState({ points: [], loading: true, error: false });

  useEffect(() => {
    let alive = true;
    const hit = cache.current.get(range);
    if (hit) { setState({ points: hit, loading: false, error: false }); return undefined; }
    setState((s) => ({ ...s, loading: true, error: false }));
    getPortfolioHistory(range)
      .then((d) => {
        const pts = d?.points ?? [];
        cache.current.set(range, pts);
        if (alive) setState({ points: pts, loading: false, error: false });
      })
      .catch(() => { if (alive) setState({ points: [], loading: false, error: true }); });
    return () => { alive = false; };
  }, [range]);

  return state;
}
