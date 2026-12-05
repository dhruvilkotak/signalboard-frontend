// pages/portfolio/PortfolioPage.jsx — the Portfolio tab on phones:
// account value (line chart over what you put in), where the money sits,
// open positions (tap to open the stock and trade there), and trade history
// with stats, filters, CSV export and details. Desktop keeps Trader view="manual".
import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { heldSymbols, portfolioSummary } from "../../features/portfolio/summary";
import {
  HISTORY_FILTERS, TRADE_COLS, csvName, downloadCSV, filterTrades, toCSV, tradeStats,
} from "../../features/portfolio/tradeHistory";
import { useOverview } from "../../features/portfolio/useOverview";
import { useTradeHistory } from "../../features/portfolio/useTradeHistory";
import { usePrices } from "../../features/quotes/usePrices";
import { Button, Change, Skeleton, cx } from "../../ui";
import StockScreen from "../home/StockScreen";
import { WATCHLIST_LIMIT } from "../home/SearchScreen";
import { MoneySplit, PositionRow, StatsStrip } from "./PortfolioParts";
import PortfolioChart from "./PortfolioChart";
import { TradeItem, TradeSheet } from "./TradeList";
import "../home/PhoneHome.css";
import "../stock/trade/trade.css";
import "./PortfolioPage.css";

const STEP = 10;

export default function PortfolioPage({ watchlist = [], onAdd, onPortfolioUpdate }) {
  const pf = useOverview();
  const history = useTradeHistory();
  const held = heldSymbols(pf.overview);
  const { prices } = usePrices(held);
  const [filter, setFilter] = useState("ALL");
  const [shown, setShown] = useState(STEP);
  const [trade, setTrade] = useState(null);
  const [open, setOpen] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { if (pf.overview?.summary) onPortfolioUpdate?.(pf.overview.summary); },
    [pf.overview]); // eslint-disable-line react-hooks/exhaustive-deps

  const sum = portfolioSummary(pf.overview, prices);
  const positions = pf.overview?.manual?.positions ?? [];
  const filtered = useMemo(() => filterTrades(history.trades, filter), [history.trades, filter]);
  const stats = useMemo(() => tradeStats(history.trades), [history.trades]);
  const totalPnl = positions.reduce((a, p) => {
    const live = prices[p.symbol]?.price ?? p.current_price ?? 0;
    return a + (live - (p.avg_buy_price ?? 0)) * p.shares;
  }, 0);

  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([pf.reload(), history.reload()]); } finally { setRefreshing(false); }
  };
  const showMore = () => {
    if (shown + STEP > filtered.length && history.hasMore) history.loadMore();
    setShown((n) => n + STEP);
  };

  if (!pf.overview && pf.loading) {
    return (
      <div className="sb-pt" aria-busy="true">
        <Skeleton width={120} /><div className="sb-pt__gap" /><Skeleton width={220} height={36} />
        <div className="sb-pt__gap" /><Skeleton height={72} radius={12} />
      </div>
    );
  }
  if (!pf.overview) {
    return (
      <div className="sb-pt sb-pt__center">
        <p className="sb-pt__title">Couldn’t load your portfolio</p>
        <Button variant="secondary" onClick={refresh} loading={refreshing}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="sb-pt">
      <div className="sb-pt__head">
        <h1 className="sb-pt__h1">Portfolio</h1>
        <button type="button" className="sb-home__refresh" onClick={refresh} aria-label="Refresh portfolio" disabled={refreshing}>
          <RefreshCw size={18} className={cx(refreshing && "sb-spin")} aria-hidden />
        </button>
      </div>
      <PortfolioChart total={sum.total} allTime={sum.allTime} allTimePct={sum.allTimePct}
                      deposits={(pf.overview.summary.total_deposited ?? 0) - (pf.overview.summary.total_withdrawn ?? 0)}
                      historySince={pf.overview.summary.history_since} />
      <MoneySplit sum={sum} deposited={pf.overview.summary.total_deposited ?? 0} />

      <section className="sb-pt__sec" aria-labelledby="sb-pt-pos">
        <div className="sb-pt__row">
          <h2 id="sb-pt-pos" className="sb-pt__h2">Open positions <span className="sb-pt__muted">{positions.length}</span></h2>
          {positions.length > 0 && <Change amount={totalPnl} show="amount" className="sb-pt__ret" />}
        </div>
        {positions.length === 0 ? (
          <p className="sb-pt__empty">No positions yet. Open any stock and tap <b>Trade</b> to buy with paper money.</p>
        ) : (
          <ul className="sb-home__list">
            {positions.map((p) => <PositionRow key={p.symbol} p={p} price={prices[p.symbol]?.price} onOpen={setOpen} />)}
          </ul>
        )}
      </section>

      <section className="sb-pt__sec" aria-labelledby="sb-pt-hist">
        <div className="sb-pt__row">
          <h2 id="sb-pt-hist" className="sb-pt__h2">History</h2>
          {filtered.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => downloadCSV(toCSV(filtered, TRADE_COLS), csvName("trades"))}>
              <Download size={16} aria-hidden /> CSV
            </Button>
          )}
        </div>
        {history.error && !history.trades.length ? (
          <p className="sb-pt__empty">Couldn’t load your trades. Tap refresh to try again.</p>
        ) : history.loading && !history.trades.length ? (
          <Skeleton height={60} radius={12} />
        ) : history.trades.length === 0 ? (
          <p className="sb-pt__empty">No trades yet.</p>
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
      </section>

      <TradeSheet t={trade} onClose={() => setTrade(null)} />
      {open && (
        <StockScreen symbol={open} quote={prices[open]} inWatchlist={watchlist.includes(open)}
                     canAdd={watchlist.length < WATCHLIST_LIMIT} onAdd={onAdd}
                     onClose={() => { setOpen(null); pf.reload(); history.reload(); }} />
      )}
    </div>
  );
}
