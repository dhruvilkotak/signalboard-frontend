// pages/home/AllocationBar.jsx — where the money sits: cash / your stocks /
// Auto-trade as one bar with a legend.
import { money } from "../../lib/format";
import "./AllocationBar.css";

export default function AllocationBar({ sum }) {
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
