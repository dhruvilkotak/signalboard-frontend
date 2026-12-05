// pages/signals/PhoneSignals.jsx — the Signals tab on phones: the lean of the
// feed, Buy/Sell and 7/45-day filters, one row per stock. A row opens the
// signal full screen; from there "Open" shows the stock (chart, trade).
// Admin tools (run job, reset cache) live in More → Admin.
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useAuthContext } from "../../App";
import { FEED_FILTERS, feedMood, filterFeed } from "../../features/signals/feed";
import { useSignalFeed } from "../../features/signals/useSignalFeed";
import { Button, Skeleton, cx } from "../../ui";
import StockScreen from "../home/StockScreen";
import { WATCHLIST_LIMIT } from "../home/SearchScreen";
import SignalDetail from "./SignalDetail";
import SignalRow from "./SignalRow";
import "../home/PhoneHome.css";
import "../portfolio/portfolio.css";
import "./signals.css";

const MOOD_TONE = { Bullish: "sb-up", Bearish: "sb-down", Neutral: "sb-pt__muted" };

function Mood({ feed }) {
  const m = feedMood(feed);
  return (
    <p className="sb-sg__mood">
      <span className={MOOD_TONE[m.label]}>{m.label}</span>
      <span className="sb-pt__muted"> · {m.buys} buy · {m.sells} sell</span>
    </p>
  );
}

export default function PhoneSignals({ watchlist = [], onAdd }) {
  const auth = useAuthContext();
  const { feed, loading, error, showAll, setShowAll, reload, remove } = useSignalFeed();
  const [filter, setFilter] = useState("ALL");
  const [open, setOpen] = useState(null);       // signal shown full screen
  const [stock, setStock] = useState(null);     // symbol opened from a signal
  const shown = filterFeed(feed, filter);

  return (
    <section className="sb-pt" aria-label="Signals">
      <div className="sb-pt__head">
        <h1 className="sb-pt__h1">Signals</h1>
        <button type="button" className="sb-home__refresh" onClick={reload} aria-label="Refresh signals" disabled={loading}>
          <RefreshCw size={18} className={cx(loading && feed.length > 0 && "sb-spin")} aria-hidden />
        </button>
      </div>
      {feed.length > 0 && <Mood feed={feed} />}

      <div className="sb-pt__filters" role="group" aria-label="Filter signals">
        {FEED_FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id}
                  className={cx("sb-chip", filter === f.id && "is-on")} onClick={() => setFilter(f.id)}>{f.label}</button>
        ))}
        <button type="button" aria-pressed={showAll} className={cx("sb-chip", showAll && "is-on")}
                onClick={() => setShowAll((v) => !v)}>{showAll ? "45 days" : "7 days"}</button>
      </div>

      {error && !feed.length ? (
        <div className="sb-pt__center">
          <p className="sb-pt__title">Couldn’t load signals</p>
          <Button variant="secondary" onClick={reload}>Try again</Button>
        </div>
      ) : loading && !feed.length ? (
        <><Skeleton height={56} radius={12} /><div className="sb-pt__gap" /><Skeleton height={56} radius={12} /><div className="sb-pt__gap" /><Skeleton height={56} radius={12} /></>
      ) : shown.length === 0 ? (
        <p className="sb-pt__empty">
          {feed.length
            ? `No ${filter === "BUY" ? "buy" : "sell"} signals ${showAll ? "in 45 days" : "this week"}.`
            : "No high-confidence signals yet. Only strong Buy and Sell calls show here; they’re made during market hours. You can also open any stock and tap AI Signal."}
        </p>
      ) : (
        <ul className="sb-pt__trades">
          {shown.map((s, i) => <SignalRow key={s.symbol || i} sig={s} onOpen={setOpen} />)}
        </ul>
      )}
      {!loading && feed.length > 0 && (
        <p className="sb-pt__small sb-pt__muted sb-sg__foot">
          High-confidence Buy and Sell calls only · one per stock · {showAll ? "last 45 days" : "last 7 days"}
        </p>
      )}

      {open && !stock && (
        <SignalDetail sig={open} isAdmin={auth?.isAdmin} onClose={() => setOpen(null)} onOpenStock={setStock}
                      onDeleted={(s) => { remove(s.symbol); setOpen(null); }} />
      )}
      {stock && (
        <StockScreen symbol={stock} inWatchlist={watchlist.includes(stock)}
                     canAdd={!!onAdd && watchlist.length < WATCHLIST_LIMIT} onAdd={onAdd}
                     onClose={() => setStock(null)} />
      )}
    </section>
  );
}
