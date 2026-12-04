// pages/home/PhoneHome.jsx — Home on phones: your watchlist.
// Tapping a stock opens it full screen (StockDetail, same as desktop).
// Search/add stays the existing SearchBar until the search screen lands.
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import SearchBar from "../../components/SearchBar";
import { useAuthContext } from "../../App";
import { usePrices } from "../../features/quotes/usePrices";
import { FILTERS, breadth, filterSymbols } from "../../features/quotes/watchlist";
import FullScreen from "../../shell/FullScreen";
import { Button, cx } from "../../ui";
import StockDetail from "../live/StockDetail";
import WatchRow from "./WatchRow";
import "./PhoneHome.css";

const time = (d) => d?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function PhoneHome({ watchlist, onAdd }) {
  const { isAdmin } = useAuthContext();
  const { prices, status, lastUpdate, refresh } = usePrices(watchlist);
  const [filter, setFilter] = useState("ALL");
  const [open, setOpen] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const shown = filterSymbols(watchlist, prices, filter);
  const { up, down } = breadth(watchlist, prices);
  const failedFirst = status === "error" && !lastUpdate;

  const onRefresh = async () => {
    setRefreshing(true);
    try { await refresh(); } finally { setRefreshing(false); }
  };

  return (
    <section className="sb-home" aria-label="Watchlist">
      <div className="sb-home__search">
        <SearchBar watchlist={watchlist} onAdd={onAdd} limit={50} />
      </div>

      <div className="sb-home__head">
        <h1 className="sb-home__title">
          Watchlist <span className="sb-home__count">{watchlist.length}</span>
        </h1>
        <button type="button" className="sb-home__refresh" onClick={onRefresh}
                aria-label="Refresh prices" disabled={refreshing}>
          <RefreshCw size={18} className={cx(refreshing && "sb-spin")} aria-hidden />
        </button>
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
          <p>Search above to add stocks and ETFs. You can track up to 50.</p>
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

      {open && (
        <FullScreen title={open} back flush onClose={() => setOpen(null)} closeLabel="Back to watchlist">
          <StockDetail symbol={open} price={prices[open]} isAdmin={isAdmin} />
        </FullScreen>
      )}
    </section>
  );
}
