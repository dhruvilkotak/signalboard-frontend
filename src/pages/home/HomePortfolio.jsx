// pages/home/HomePortfolio.jsx — the portfolio part of Home on phones:
// account value + line chart (ranges, drag to read), where the money sits,
// and your own stocks (tap to open and trade). Trade history is in More → Trades.
import { money } from "../../lib/format";
import { Change, Skeleton } from "../../ui";
import PortfolioChart from "../portfolio/PortfolioChart";
import { PositionRow } from "../portfolio/PortfolioParts";
import AllocationBar from "./AllocationBar";
import "../portfolio/portfolio.css";

export default function HomePortfolio({ pf, sum, prices, onOpenStock }) {
  if (!sum) {
    if (pf.loading) {
      return (
        <section className="sb-hp" aria-busy="true" aria-label="Portfolio">
          <Skeleton width={200} height={36} /><div className="sb-pt__gap" /><Skeleton height={180} radius={12} />
        </section>
      );
    }
    return pf.error ? <p className="sb-hp__err">Couldn’t load your portfolio. Tap refresh to try again.</p> : null;
  }

  const s = pf.overview.summary;
  const positions = pf.overview.manual?.positions ?? [];
  const totalPnl = positions.reduce((a, p) => {
    const live = prices[p.symbol]?.price ?? p.current_price ?? 0;
    return a + (live - (p.avg_buy_price ?? 0)) * p.shares;
  }, 0);

  return (
    <section className="sb-hp" aria-label="Portfolio">
      <p className="sb-hp__label">Paper portfolio</p>
      <PortfolioChart total={sum.total} allTime={sum.allTime} allTimePct={sum.allTimePct}
                      today={sum.today} todayPct={sum.todayPct}
                      deposits={(s.total_deposited ?? 0) - (s.total_withdrawn ?? 0)}
                      historySince={s.history_since} />
      <AllocationBar sum={sum} />
      <p className="sb-pt__small sb-pt__muted">Deposited {money((s.total_deposited ?? 0) - (s.total_withdrawn ?? 0))} · paper money only</p>

      {positions.length > 0 && (
        <div className="sb-pt__sec">
          <div className="sb-pt__row">
            <h2 className="sb-pt__h2">Your stocks <span className="sb-pt__muted">{positions.length}</span></h2>
            <Change amount={totalPnl} show="amount" className="sb-pt__ret" />
          </div>
          <ul className="sb-home__list">
            {positions.map((p) => <PositionRow key={p.symbol} p={p} price={prices[p.symbol]?.price} onOpen={onOpenStock} />)}
          </ul>
        </div>
      )}
    </section>
  );
}
