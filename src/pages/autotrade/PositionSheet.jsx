// pages/autotrade/PositionSheet.jsx — tap a held stock: the bot's holding,
// the sell bar, the three sell rules in words, and a link to the stock page.
import { ChevronRight } from "lucide-react";
import { money, signedMoney, signedPct } from "../../lib/format";
import { Button, Sheet } from "../../ui";
import { Line } from "../stock/trade/TradeSheets";
import { SellBar } from "./PositionRow";

export default function PositionSheet({ pos, v, strategy, onView, onClose }) {
  if (!pos) return null;
  return (
    <Sheet open title={`${pos.symbol} in ${strategy}`} onClose={onClose}
           footer={<Button block variant="secondary" onClick={() => onView(pos.symbol)}>View {pos.symbol} <ChevronRight size={16} aria-hidden /></Button>}>
      <p className="sb-at__big">{money(v.value)}</p>
      <p className={`sb-at__pnl ${v.pnl >= 0 ? "sb-up" : "sb-down"}`}>{signedMoney(v.pnl)} ({signedPct(v.pnlPct)})</p>
      <dl className="sb-trade__facts">
        <Line label="Shares">{v.shares.toFixed(4)}</Line>
        <Line label="Bought at">{money(v.buy)}</Line>
        <Line label="Now">{money(v.price)}</Line>
        <Line label="Peak since buying">{money(v.peak)}</Line>
        {v.target && <Line label="Target">{money(v.target)}</Line>}
        {pos.signal_confidence && <Line label="Bought on">{pos.signal_confidence} signal</Line>}
      </dl>
      <SellBar v={v} />
      <p className="sb-pt__small sb-pt__muted sb-at__rules-h">The bot sells when the first of these happens:</p>
      <ol className="sb-at__rules">
        <li>A high-confidence <b>SELL</b> signal for {pos.symbol}.</li>
        <li className={v.trigger === "trail" ? "is-hit" : undefined}>
          Price drops below <b className="sb-amber">{money(v.trail)}</b>, {v.stopPct}% under the peak (trailing stop).
          {v.trigger !== "trail" && <span className="sb-pt__muted"> {money(Math.max(0, v.price - v.trail))} away.</span>}
        </li>
        <li className={v.trigger === "hard" ? "is-hit" : undefined}>
          Price drops below <b className="sb-down">{money(v.hard)}</b>, {v.stopPct}% under the buy price (hard stop).
          {v.trigger !== "hard" && <span className="sb-pt__muted"> {money(Math.max(0, v.price - v.hard))} away.</span>}
        </li>
      </ol>
    </Sheet>
  );
}
