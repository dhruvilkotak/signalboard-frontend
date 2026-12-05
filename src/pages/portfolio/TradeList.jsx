// pages/portfolio/TradeList.jsx — history rows and the details sheet.
import { fmtDateTime, parseBuyPrice, triggerLabel } from "../../features/portfolio/tradeHistory";
import { money, signedMoney, signedPct } from "../../lib/format";
import { Sheet, cx } from "../../ui";

const shortDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");

export function TradeItem({ t, onOpen }) {
  const isBuy = t.action === "BUY";
  const hasPnl = !isBuy && t.pnl != null;
  return (
    <li>
      <button type="button" className="sb-pt__trade" onClick={() => onOpen(t)}>
        <span className={cx("sb-pt__act", isBuy ? "is-buy" : "is-sell")}>{t.action}</span>
        <span className="sb-pt__tid">
          <span className="sb-pt__tsym">{t.symbol}</span>
          <span className="sb-pt__small sb-pt__muted">{shortDate(t.timestamp)} · {triggerLabel(t.trigger)}</span>
        </span>
        <span className="sb-pt__tnum">
          {hasPnl
            ? <span className={t.pnl >= 0 ? "sb-up" : "sb-down"}>{signedMoney(t.pnl)}</span>
            : <span>{money(t.total)}</span>}
          <span className="sb-pt__small sb-pt__muted">{Number(t.shares).toFixed(4)} @ {money(t.price)}</span>
        </span>
      </button>
    </li>
  );
}

export function TradeSheet({ t, onClose }) {
  if (!t) return null;
  const isBuy = t.action === "BUY";
  const buyPrice = isBuy ? null : parseBuyPrice(t.reason);
  const rows = [
    ["Date", fmtDateTime(t.timestamp)],
    ["Shares", Number(t.shares ?? 0).toFixed(4)],
    !isBuy && buyPrice ? ["Bought at", money(buyPrice)] : null,
    [isBuy ? "Price" : "Sold at", money(t.price)],
    [isBuy ? "Invested" : "Proceeds", money(t.total)],
    !isBuy ? ["Realized P&L", t.pnl != null ? signedMoney(t.pnl) : "—", t.pnl >= 0 ? "sb-up" : "sb-down"] : null,
    !isBuy ? ["Return", t.pnl_pct != null ? signedPct(t.pnl_pct) : "—", t.pnl_pct >= 0 ? "sb-up" : "sb-down"] : null,
    ["Cash after", money(t.balance_after)],
    ["Trigger", triggerLabel(t.trigger)],
    t.strategy_key ? ["Strategy", t.strategy_key] : null,
    t.signal_confidence ? ["Signal", t.signal_confidence] : null,
  ].filter(Boolean);
  return (
    <Sheet open title={`${t.action === "BUY" ? "Bought" : "Sold"} ${t.symbol}`} onClose={onClose}>
      <dl className="sb-trade__facts">
        {rows.map(([l, v, tone]) => (
          <div key={l} className="sb-trade__line"><dt>{l}</dt><dd className={tone}>{v}</dd></div>
        ))}
      </dl>
      {t.reason && <p className="sb-pt__reason">{t.reason}</p>}
    </Sheet>
  );
}
