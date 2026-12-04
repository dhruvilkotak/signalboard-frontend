// pages/home/SearchScreen.jsx — find stocks, ETFs and crypto (phones).
// Tap a result to open it; tap + to add it to your watchlist.
import { useEffect, useRef } from "react";
import { Check, Plus, Search } from "lucide-react";
import { typeLabel, useSymbolSearch } from "../../features/search/useSymbolSearch";
import { direction, money, signedPct } from "../../lib/format";
import FullScreen from "../../shell/FullScreen";
import { Skeleton, cx } from "../../ui";
import "./SearchScreen.css";

export const WATCHLIST_LIMIT = 50;

export default function SearchScreen({ watchlist, onAdd, onOpen, onClose }) {
  const { query, setQuery, results, loading, error } = useSymbolSearch();
  const inputRef = useRef(null);
  const atLimit = watchlist.length >= WATCHLIST_LIMIT;
  const typed = query.trim().length > 0;

  useEffect(() => { inputRef.current?.focus(); }, []);

  return (
    <FullScreen title="Search" onClose={onClose} closeLabel="Close search">
      <div className="sb-search">
        <label className="sb-search__box">
          <Search size={18} aria-hidden className="sb-search__icon" />
          <input
            ref={inputRef}
            type="search"
            inputMode="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            enterKeyHint="search"
            className="sb-search__input"
            placeholder="Name or symbol"
            aria-label="Search by name or symbol"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <p className={cx("sb-search__limit", atLimit && "is-full")}>
          {atLimit
            ? `Watchlist full (${watchlist.length}/${WATCHLIST_LIMIT}). Remove one to add more.`
            : `${watchlist.length}/${WATCHLIST_LIMIT} in your watchlist`}
        </p>

        {!typed ? (
          <p className="sb-search__hint">Search stocks, ETFs and crypto by name or symbol.</p>
        ) : loading && results.length === 0 ? (
          <ul className="sb-search__list" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="sb-sres sb-sres--loading"><Skeleton width="40%" /><Skeleton width={60} /></li>
            ))}
          </ul>
        ) : error ? (
          <p className="sb-search__hint">Search isn’t working right now. Try again in a moment.</p>
        ) : results.length === 0 ? (
          <p className="sb-search__hint">No results for “{query.trim()}”</p>
        ) : (
          <ul className="sb-search__list">
            {results.map((r) => {
              const already = watchlist.includes(r.symbol);
              return (
                <li key={r.symbol} className="sb-sres">
                  <button type="button" className="sb-sres__main" onClick={() => onOpen(r.symbol)}>
                    <span className="sb-sres__id">
                      <span className="sb-sres__top">
                        <span className="sb-sres__sym">{r.symbol}</span>
                        <span className="sb-sres__tag">{typeLabel(r.type)}</span>
                        {r.exchange && <span className="sb-sres__ex">{r.exchange}</span>}
                      </span>
                      <span className="sb-sres__name">{r.name}</span>
                    </span>
                    {r.price != null && (
                      <span className="sb-sres__num">
                        <span className="sb-sres__price">{money(r.price)}</span>
                        <span className={`sb-sres__chg sb-sres__chg--${direction(r.change_pct)}`}>{signedPct(r.change_pct)}</span>
                      </span>
                    )}
                  </button>
                  {already ? (
                    <span className="sb-sres__add is-added" aria-label={`${r.symbol} is in your watchlist`}>
                      <Check size={18} aria-hidden />
                    </span>
                  ) : (
                    <button type="button" className="sb-sres__add" disabled={atLimit}
                            onClick={() => onAdd(r.symbol)} aria-label={`Add ${r.symbol} to watchlist`}>
                      <Plus size={20} aria-hidden />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </FullScreen>
  );
}
