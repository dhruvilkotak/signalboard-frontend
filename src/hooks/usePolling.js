// hooks/usePolling.js — run `fn` now, then every `ms`, but only while the
// page is visible. When the app comes back to the front it runs again right
// away if the last run is older than `ms` (so returning users see fresh data
// without paying for refreshes nobody saw). Changing `key` restarts it
// (e.g. a new watchlist fetches at once).
import { useEffect, useRef } from "react";

const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";

export function usePolling(fn, ms, { enabled = true, key } = {}) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!enabled) return undefined;
    let last = 0;
    let timer = null;
    const run = () => { last = Date.now(); fnRef.current(); };
    const start = () => { clearInterval(timer); timer = setInterval(() => { if (!hidden()) run(); }, ms); };
    const onVisible = () => {
      if (hidden()) return;
      if (Date.now() - last >= ms) run();
      start();
    };

    run();
    start();
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [ms, enabled, key]);
}
