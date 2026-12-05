// features/signals/useSignalFeed.js — the signal feed (one row per symbol).
// Loads on mount and whenever the 7 / 45-day window changes.
import { useCallback, useEffect, useState } from "react";
import { getSignalFeed } from "../../lib/api";
import { newestFirst } from "./feed";

export function useSignalFeed() {
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSignalFeed(showAll);
      setFeed(newestFirst(data?.signals || []));
    } catch (e) {
      setError(e?.message || "Couldn’t load signals");
    } finally {
      setLoading(false);
    }
  }, [showAll]);

  useEffect(() => { reload(); }, [reload]);

  const remove = useCallback((symbol) => setFeed((prev) => prev.filter((s) => s.symbol !== symbol)), []);

  return { feed, loading, error, showAll, setShowAll, reload, remove };
}
