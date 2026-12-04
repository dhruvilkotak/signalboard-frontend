// features/search/useSymbolSearch.js — typeahead search via /api/search.
// Debounced; ignores answers to older queries so fast typing can't show
// stale results.
//
// const { query, setQuery, results, loading, error } = useSymbolSearch();
import { useEffect, useRef, useState } from "react";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";
export const SEARCH_DELAY_MS = 220;

export function useSymbolSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const latest = useRef(0);

  useEffect(() => {
    const q = query.trim();
    const id = ++latest.current;
    if (!q) { setResults([]); setLoading(false); setError(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/api/search/?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (id !== latest.current) return;
        setResults(Array.isArray(data) ? data : []);
        setError(false);
      } catch {
        if (id !== latest.current) return;
        setResults([]);
        setError(true);
      } finally {
        if (id === latest.current) setLoading(false);
      }
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [query]);

  return { query, setQuery, results, loading, error };
}

/** "ETF" | "Crypto" | "Stock" label for a search result type */
export const typeLabel = (type) =>
  type === "ETF" ? "ETF" : type === "CRYPTOCURRENCY" ? "Crypto" : "Stock";
