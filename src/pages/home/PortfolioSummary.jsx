// pages/home/PortfolioSummary.jsx — top of Home on phones: total value,
// all-time and today's change, where the money sits (cash / your stocks /
// Auto-trade), your stocks, and a link into Auto-trade.
import { Repeat2 } from "lucide-react";
import { compact, money } from "../../lib/format";
import { Change, RowButton, Skeleton, Sparkline } from "../../ui";
import "./PortfolioSummary.css";

function AllocationBar({ sum }) {
  const parts = [
    ["Cash", sum.cash, "cash"],
    ["Your stocks", sum.stocks, "stocks"],
    ["Auto-trade", sum.auto, "auto"],
  ];
  const total = parts.reduce((a, [, v]) => a + Math.max(0, v), 0) || 1;
  return (
    <div className="sb-pf__alloc">
      <div className="sb-pf__bar" role="img"
           aria-label={parts.map(([l, v]) => `${l} ${money(v)}`).join(", ")}>
        {parts.map(([l, v, k]) => v > 0 && (
          <span key={k} className={`sb-pf__seg sb-pf__seg--${k}`} style={{ width: `${(v / total) * 100}%` }} />
        ))}
      </div>
      <ul className="sb-pf__legend">
        {parts.map(([l, v, k]) => (
          <li key={k}><span className={`sb-pf__key sb-pf__seg--${k}`} aria-hidden />{l} <b>{money(v)}</b></li>
        ))}
      </ul>
    </div>
  );
}

function HoldingRow({ h, onOpen }) {
  return (
    <li>
      <button type="button" className="sb-wrow" onClick={() => onOpen(h.symbol)}
              aria-label={`${h.symbol}, ${compact(h.shares)} shares, ${money(h.value)}`}>
        <span className="sb-wrow__id">
          <span className="sb-wrow__sym">{h.symbol}</span>
          <span className="sb-wrow__name">{Number(h.shares).toFixed(h.shares % 1 ? 4 : 0)} shares</span>
        </span>
        <Sparkline points={h.spark} baseline={h.prevClose} change={h.changePct} />
        <span className="sb-wrow__num">
          <span className="sb-wrow__price">{money(h.value)}</span>
          {h.changePct != null && <Change pct={h.changePct} show="pct" className="sb-pf__today" />}
        </span>
      </button>
    </li>
  );
}

export default function PortfolioSummary({ sum, holdings, loading, error, onOpenStock, onOpenAuto }) {
  if (loading && !sum) {
    return (
      <section className="sb-pf" aria-busy="true" aria-label="Portfolio">
        <Skeleton width={90} /><div className="sb-pf__gap" />
        <Skeleton width={200} height={36} /><div className="sb-pf__gap" />
        <Skeleton width={160} />
      </section>
    );
  }
  if (!sum) {
    return error ? <p className="sb-pf__err">Couldn’t load your portfolio. Tap refresh to try again.</p> : null;
  }
  return (
    <section className="sb-pf" aria-label="Portfolio">
      <p className="sb-pf__label">Paper portfolio</p>
      <p className="sb-pf__total">{money(sum.total)}</p>
      <p className="sb-pf__line"><Change amount={sum.allTime} pct={sum.allTimePct} /> <span>All time</span></p>
      {sum.today != null && (
        <p className="sb-pf__line"><Change amount={sum.today} pct={sum.todayPct} /> <span>Today</span></p>
      )}

      <AllocationBar sum={sum} />

      {holdings.length > 0 && (
        <>
          <h2 className="sb-pf__h">Your stocks</h2>
          <ul className="sb-home__list">
            {holdings.map((h) => <HoldingRow key={h.symbol} h={h} onOpen={onOpenStock} />)}
          </ul>
        </>
      )}

      {sum.auto > 0 && (
        <div className="sb-pf__card">
          <RowButton icon={Repeat2} label="In Auto-trade" hint="Strategies trading for you"
                     value={money(sum.auto)} onClick={onOpenAuto} />
        </div>
      )}
    </section>
  );
}
