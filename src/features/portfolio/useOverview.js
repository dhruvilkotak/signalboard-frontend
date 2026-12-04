// features/portfolio/useOverview.js — /api/portfolio/overview, refreshed
// every minute (same pace as prices) and on demand.
import { useCallback, useEffect, useState } from "react";
import { getPortfolioOverview } from "../../lib/api";

export const OVERVIEW_POLL_MS = 60_000;

export function useOverview({ poll = true } = {}) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setOverview(await getPortfolioOverview()); setError(false); }
    catch { setError(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    if (!poll) return undefined;
    const id = setInterval(load, OVERVIEW_POLL_MS);
    return () => clearInterval(id);
  }, [load, poll]);

  return { overview, loading, error, reload: load };
}
