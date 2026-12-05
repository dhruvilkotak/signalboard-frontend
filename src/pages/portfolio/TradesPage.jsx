// pages/portfolio/TradesPage.jsx — More → Trades on phones: your trade
// history with stats, filters, CSV export and a details sheet per trade.
// (Wallet activity can join this page later.) Desktop keeps Manual Trades.
import { useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  HISTORY_FILTERS, TRADE_COLS, csvName, downloadCSV, filterTrades, toCSV, tradeStats,
} from "../../features/portfolio/tradeHistory";
import { useTradeHistory } from "../../features/portfolio/useTradeHistory";
import { Button, Skeleton, cx } from "../../ui";
import { StatsStrip } from "./PortfolioParts";
import { TradeItem, TradeSheet } from "./TradeList";
import "../home/PhoneHome.css";
import "../stock/trade/trade.css";
import "./portfolio.css";

const STEP = 10;

export default function TradesPage() {
  const history = useTradeHistory();
  const [filter, setFilter] = useState("ALL");
  const [shown, setShown] = useState(STEP);
  const [trade, setTrade] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => filterTrades(history.trades, filter), [history.trades, filter]);
  const stats = useMemo(() => tradeStats(history.trades), [history.trades]);

  const refresh = async () => {
    setRefreshing(true);
    try { await history.reload(); } finally { setRefreshing(false); }
  };
  const showMore = () => {
    if (shown + STEP > filtered.length && history.hasMore) history.loadMore();
    setShown((n) => n + STEP);
  };

  return (
    <div className="sb-pt">
      <div className="sb-pt__head">
        <h1 className="sb-pt__h1">Trades</h1>
        <span className="sb-home__actions">
          {filtered.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => downloadCSV(toCSV(filtered, TRADE_COLS), csvName("trades"))}>
              <Download size={16} aria-hidden /> CSV
            </Button>
          )}
          <button type="button" className="sb-home__refresh" onClick={refresh} aria-label="Refresh trades" disabled={refreshing}>
            <RefreshCw size={18} className={cx(refreshing && "sb-spin")} aria-hidden />
          </button>
        </span>
      </div>
      <p className="sb-pt__small sb-pt__muted">Your paper buys and sells, newest first.</p>

      {history.error && !history.trades.length ? (
        <div className="sb-pt__center">
          <p className="sb-pt__title">Couldn’t load your trades</p>
          <Button variant="secondary" onClick={refresh} loading={refreshing}>Try again</Button>
        </div>
      ) : history.loading && !history.trades.length ? (
        <><div className="sb-pt__gap" /><Skeleton height={60} radius={12} /><div className="sb-pt__gap" /><Skeleton height={240} radius={12} /></>
      ) : history.trades.length === 0 ? (
        <p className="sb-pt__empty">No trades yet. Open any stock and tap <b>Trade</b> to buy with paper money.</p>
      ) : (
        <>
          {stats.closed > 0 && <StatsStrip stats={stats} />}
          <div className="sb-pt__filters" role="group" aria-label="Filter trades">
            {HISTORY_FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id}
                      className={cx("sb-chip", filter === f.id && "is-on")}
                      onClick={() => { setFilter(f.id); setShown(STEP); }}>{f.label}</button>
            ))}
          </div>
          {filtered.length === 0 ? (
            <p className="sb-pt__empty">No trades match this filter.</p>
          ) : (
            <ul className="sb-pt__trades">
              {filtered.slice(0, shown).map((t, i) => <TradeItem key={`${t.timestamp}-${t.symbol}-${i}`} t={t} onOpen={setTrade} />)}
            </ul>
          )}
          {(shown < filtered.length || history.hasMore) && (
            <Button block variant="secondary" loading={history.loading} onClick={showMore}>Show more</Button>
          )}
        </>
      )}

      <TradeSheet t={trade} onClose={() => setTrade(null)} />
    </div>
  );
}
