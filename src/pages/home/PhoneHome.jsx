// pages/home/PhoneHome.jsx — Home on phones: your watchlist.
// Tapping a stock opens it full screen (StockDetail, same as desktop).
// Search opens full screen; Edit removes stocks.
import { useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { heldSymbols, holdings as toHoldings, portfolioSummary } from "../../features/portfolio/summary";
import { useOverview } from "../../features/portfolio/useOverview";
import { usePrices } from "../../features/quotes/usePrices";
import { FILTERS, breadth, filterSymbols } from "../../features/quotes/watchlist";
import { Button, cx } from "../../ui";
import EditWatchlist from "./EditWatchlist";
import PortfolioSummary from "./PortfolioSummary";
import SearchScreen, { WATCHLIST_LIMIT } from "./SearchScreen";
import StockScreen from "./StockScreen";
import WatchRow from "./WatchRow";
import "./PhoneHome.css";

const time = (d) => d?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function PhoneHome({ watchlist, onAdd, onRemove, onNavigate }) {
  const pf = useOverview();
  const held = heldSymbols(pf.overview);
  const symbols = useMemo(() => [...new Set([...watchlist, ...held])], [watchlist.join(","), held.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const { prices, status, lastUpdate, refresh } = usePrices(symbols);
  const sum = portfolioSummary(pf.overview, prices);
  const [filter, setFilter] = useState("ALL");
  const [open, setOpen] = useState(null);         // symbol shown full screen
  const [searching, setSearching] = useState(false);
  const [editing, setEditing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const shown = filterSymbols(watchlist, prices, filter);
  const { up, down } = breadth(watchlist, prices);
  const failedFirst = status === "error" && !lastUpdate;

  const onRefresh = async () => {
    setRefreshing(true);
    try { await Promise.all([refresh(), pf.reload()]); } finally { setRefreshing(false); }
  };

  return (
    <section className="sb-home" aria-label="Home">
      <PortfolioSummary sum={sum} holdings={toHoldings(pf.overview, prices)} loading={pf.loading} error={pf.error}
                        onOpenStock={setOpen} onOpenAuto={() => onNavigate?.("trader")} />

      <button type="button" className="sb-home__search" onClick={() => setSearching(true)}>
        <Search size={18} aria-hidden /> Search stocks, ETFs, crypto
      </button>

      <div className="sb-home__head">
        <h1 className="sb-home__title">
          Watchlist <span className="sb-home__count">{watchlist.length}</span>
        </h1>
        <span className="sb-home__actions">
          {watchlist.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
          )}
          <button type="button" className="sb-home__refresh" onClick={onRefresh}
                  aria-label="Refresh prices" disabled={refreshing}>
            <RefreshCw size={18} className={cx(refreshing && "sb-spin")} aria-hidden />
          </button>
        </span>
      </div>

      <p className="sb-home__meta" role="status">
        {status === "error" ? (
          <span className="sb-home__err">Couldn’t update prices{lastUpdate ? ` · showing ${time(lastUpdate)}` : ""}</span>
        ) : status === "loading" ? (
          "Loading prices…"
        ) : (
          <>Updated {time(lastUpdate)} · <span className="sb-up">{up} up</span> · <span className="sb-down">{down} down</span></>
        )}
      </p>

      <div className="sb-home__filters" role="group" aria-label="Filter watchlist">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id}
                  className={cx("sb-chip", filter === f.id && "is-on")} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      {watchlist.length === 0 ? (
        <div className="sb-home__empty">
          <p className="sb-home__empty-title">Your watchlist is empty</p>
          <p>Add stocks and ETFs to follow their prices. You can track up to {WATCHLIST_LIMIT}.</p>
          <Button onClick={() => setSearching(true)}>Search to add</Button>
        </div>
      ) : failedFirst ? (
        <div className="sb-home__empty">
          <p className="sb-home__empty-title">Couldn’t load prices</p>
          <p>Check your connection and try again.</p>
          <Button variant="secondary" onClick={onRefresh} loading={refreshing}>Try again</Button>
        </div>
      ) : shown.length === 0 ? (
        <div className="sb-home__empty">
          <p>No {filter === "ETF" ? "ETFs" : "stocks"} in your watchlist.</p>
        </div>
      ) : (
        <ul className="sb-home__list">
          {shown.map((s) => <WatchRow key={s} symbol={s} quote={prices[s]} onOpen={setOpen} />)}
        </ul>
      )}

      <p className="sb-home__foot">Prices from Yahoo Finance, refreshed every minute. May be delayed.</p>

      {searching && (
        <SearchScreen watchlist={watchlist} onAdd={onAdd} onOpen={setOpen} onClose={() => setSearching(false)} />
      )}
      {open && (
        <StockScreen
          symbol={open}
          quote={prices[open]}
          inWatchlist={watchlist.includes(open)}
          canAdd={watchlist.length < WATCHLIST_LIMIT}
          onAdd={onAdd}
          onClose={() => { setOpen(null); pf.reload(); }}
        />
      )}
      <EditWatchlist open={editing} watchlist={watchlist} prices={prices}
                     onRemove={onRemove} onClose={() => setEditing(false)} />
    </section>
  );
}
