// features/news/useNews.js — recent articles for a symbol (/api/news/{symbol}).
// Moved out of NewsTab.jsx so phones and desktop share it.
import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";

export function useNews(symbol) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!symbol) return;
    let alive = true;
    setLoading(true);
    setError(null);
    setArticles([]);
    fetch(`${API}/api/news/${symbol}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((data) => { if (alive) setArticles(Array.isArray(data) ? data : []); })
      .catch(() => { if (alive) setError("Failed to load news."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [symbol]);

  return { articles, loading, error };
}

/** "just now" · "5m ago" · "3h ago" · "Dec 2" */
export function timeAgo(isoString, now = Date.now()) {
  if (!isoString) return "";
  try {
    const diff = Math.floor((now - new Date(isoString)) / 60000);
    if (Number.isNaN(diff)) return "";
    if (diff < 1) return "just now";
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return new Date(isoString).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return ""; }
}
