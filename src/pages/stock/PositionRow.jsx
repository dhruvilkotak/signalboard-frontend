// pages/stock/PositionRow.jsx — "Your position" summary; opens buy/sell.
import { Briefcase } from "lucide-react";
import { positionStats } from "../../features/portfolio/usePosition";
import { money } from "../../lib/format";
import { Change, RowButton } from "../../ui";

export default function PositionRow({ symbol, holding, livePrice, onOpen }) {
  const { position, loading, error } = holding;
  const stats = positionStats(position, livePrice);

  const hint = loading ? "Loading…"
    : error ? "Couldn’t load your position"
    : stats ? `${stats.shares} share${stats.shares === 1 ? "" : "s"} · avg ${money(stats.avg)}`
    : `You don’t own ${symbol} · buy with paper money`;

  const value = stats ? (
    <span className="sb-sp__posval">
      <span>{money(stats.value)}</span>
      <Change amount={stats.pnl} pct={stats.pnlPct} />
    </span>
  ) : null;

  return <RowButton icon={Briefcase} label="Your position" hint={hint} value={value} onClick={onOpen} />;
}
