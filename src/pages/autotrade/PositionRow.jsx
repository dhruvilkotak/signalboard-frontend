// pages/autotrade/PositionRow.jsx — a stock the strategy holds: value, P&L
// and where it would be sold. SellBar draws hard stop → trailing stop → peak.
import { money, signedMoney, signedPct } from "../../lib/format";
import { cx } from "../../ui";

export function SellBar({ v }) {
  return (
    <div className="sb-at__sell">
      <div className="sb-at__bar" role="img"
           aria-label={`Price ${money(v.price)}; trailing stop ${money(v.trail)}, hard stop ${money(v.hard)}, peak ${money(v.peak)}`}>
        <span className="sb-at__mark" style={{ left: `${v.marker}%` }} />
      </div>
      <div className="sb-pt__row sb-pt__small">
        <span className="sb-down">Stop {money(v.hard)}</span>
        <span className="sb-amber">Trail {money(v.trail)}</span>
        <span className="sb-up">Peak {money(v.peak)}</span>
      </div>
    </div>
  );
}

export default function PositionRow({ pos, v, onOpen }) {
  return (
    <li>
      <button type="button" className="sb-pt__trade" onClick={() => onOpen(pos)}
              aria-label={`${pos.symbol}, ${money(v.value)}, ${signedMoney(v.pnl)}`}>
        <span className="sb-pt__tid">
          <span className="sb-pt__tsym">{pos.symbol}</span>
          <span className="sb-pt__small sb-pt__muted">{v.shares.toFixed(4)} sh · {money(v.value)}</span>
        </span>
        <span className="sb-pt__tnum">
          <span className={v.pnl >= 0 ? "sb-up" : "sb-down"}>{signedMoney(v.pnl)} ({signedPct(v.pnlPct)})</span>
          <span className={cx("sb-pt__small", v.trigger ? "sb-down" : "sb-pt__muted")}>
            {v.trigger ? "selling now" : `sells below ${money(v.sellsBelow)}`}
          </span>
        </span>
      </button>
    </li>
  );
}
