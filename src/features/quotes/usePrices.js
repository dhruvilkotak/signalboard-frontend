// features/quotes/usePrices.js — watchlist quotes from /api/quote/batch.
// Polls every 60 s while visible (paused in the background); `refresh()` fetches now. Moved out of LiveDashboard.jsx.
//
// status: "loading" (nothing yet) | "live" (last fetch worked) | "error"
import { useCallback, useState } from "react";
import { usePolling } from "../../hooks/usePolling";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";
export const POLL_MS = 60_000;
const BATCH = 30;   // backend limit per request

async function fetchBatch(symbols) {
  const res = await fetch(`${API}/api/quote/batch/${symbols.join(",")}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function usePrices(watchlist) {
  const [prices, setPrices] = useState({});
  const [status, setStatus] = useState("loading");
  const [lastUpdate, setLU] = useState(null);
  const key = watchlist.join(",");

  const fetchAll = useCallback(async () => {
    if (!watchlist.length) return;
    try {
      const chunks = [];
      for (let i = 0; i < watchlist.length; i += BATCH) chunks.push(watchlist.slice(i, i + BATCH));
      const results = await Promise.all(chunks.map(fetchBatch));
      const data = Object.assign({}, ...results);
      Object.values(data).forEach((p) => {
        if (p.ext_price && p.price) p.ext_change = ((p.ext_price - p.price) / p.price * 100).toFixed(2);
      });
      setPrices((prev) => ({ ...prev, ...data }));
      setStatus("live");
      setLU(new Date());
    } catch {
      setStatus("error");
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Every minute while the app is on screen; paused in the background.
  usePolling(fetchAll, POLL_MS, { key });

  return { prices, status, lastUpdate, refresh: fetchAll };
}
