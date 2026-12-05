// features/portfolio/useOverview.js — /api/portfolio/overview.
// Each load costs ~7–15 Firestore reads, so it refreshes every 5 minutes
// while the app is visible (paused in the background), on return to the app,
// and on demand (refresh button, after a trade). Day-to-day price moves come
// from live quotes, so nothing on screen waits on this.
import { useCallback, useEffect, useState } from "react";
import { usePolling } from "../../hooks/usePolling";
import { getPortfolioOverview } from "../../lib/api";

export const OVERVIEW_POLL_MS = 5 * 60_000;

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

  usePolling(load, OVERVIEW_POLL_MS, { enabled: poll });
  useEffect(() => { if (!poll) load(); }, [load, poll]);   // one-off load

  return { overview, loading, error, reload: load };
}
