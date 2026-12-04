// pages/portfolio/PortfolioParts.jsx — building blocks of the phone
// Portfolio page: money split, open positions, history stats and daily bars.
import { useState } from "react";
import { money, signedMoney } from "../../lib/format";
import { Change, cx } from "../../ui";

export function MoneySplit({ sum, deposited }) {
  const cells = [["Cash", sum.cash], ["Your stocks", sum.stocks], ["Auto-trade", sum.auto]];
  return (
    <>
      <dl className="sb-pt__split">
        {cells.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{money(v)}</dd></div>)}
      </dl>
      <p className="sb-pt__muted sb-pt__small">Deposited {money(deposited)} · paper money only</p>
    </>
  );
}

export function PositionRow({ p, price, onOpen }) {
  const live = price ?? p.current_price ?? p.avg_buy_price ?? 0;
  const avg = p.avg_buy_price ?? p.buy_price ?? 0;
  const value = live * p.shares;
  const pnl = avg ? value - avg * p.shares : p.unrealized_pnl ?? 0;
  const pct = avg ? ((live - avg) / avg) * 100 : p.unrealized_pnl_pct ?? 0;
  return (
    <li>
      <button type="button" className="sb-wrow" onClick={() => onOpen(p.symbol)}
              aria-label={`${p.symbol}, ${money(value)}, ${signedMoney(pnl)} total return`}>
        <span className="sb-wrow__id">
          <span className="sb-wrow__sym">{p.symbol}</span>
          <span className="sb-wrow__name">{Number(p.shares).toFixed(p.shares % 1 ? 4 : 0)} sh · avg {money(avg)}</span>
        </span>
        <span className="sb-wrow__num">
          <span className="sb-wrow__price">{money(value)}</span>
          <Change amount={pnl} pct={pct} className="sb-pt__ret" />
        </span>
      </button>
    </li>
  );
}

export function StatsStrip({ stats }) {
  const items = [
    ["Trades", String(stats.total), ""],
    ["Win rate", `${stats.winRate}%`, stats.closed ? (stats.winRate >= 50 ? "sb-up" : "sb-down") : ""],
    ["Realized", signedMoney(stats.realized), stats.realized >= 0 ? "sb-up" : "sb-down"],
    ["Avg / trade", signedMoney(stats.avg), stats.avg >= 0 ? "sb-up" : "sb-down"],
  ];
  return (
    <dl className="sb-pt__stats">
      {items.map(([l, v, tone]) => <div key={l}><dt>{l}</dt><dd className={tone}>{v}</dd></div>)}
    </dl>
  );
}

/** Up/down bars for realized P&L per day, oldest → newest. Tap a bar for details. */
export function DailyBars({ days }) {
  const [picked, setPicked] = useState(null);
  if (!days.length) return null;
  const list = [...days].reverse();
  const max = Math.max(...list.map((d) => Math.abs(d.pnl)), 1);
  const shown = picked ?? list[list.length - 1];
  return (
    <div className="sb-pt__daily">
      <p className="sb-pt__small sb-pt__muted">
        Daily realized P&L · <b className={shown.pnl >= 0 ? "sb-up" : "sb-down"}>{signedMoney(shown.pnl)}</b> on {shown.day}
        {" "}({shown.trades} sale{shown.trades === 1 ? "" : "s"})
      </p>
      <div className="sb-pt__bars" role="group" aria-label="Daily realized profit">
        {list.map((d) => (
          <button key={d.day} type="button" aria-pressed={shown.day === d.day}
                  aria-label={`${d.day}: ${signedMoney(d.pnl)}`}
                  className={cx("sb-pt__bar", d.pnl >= 0 ? "is-up" : "is-down", shown.day === d.day && "is-on")}
                  onClick={() => setPicked(d)}>
            <span style={{ height: `${Math.max(6, (Math.abs(d.pnl) / max) * 100)}%` }} />
          </button>
        ))}
      </div>
    </div>
  );
}
