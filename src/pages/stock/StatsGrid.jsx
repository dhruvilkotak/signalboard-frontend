// pages/stock/StatsGrid.jsx — today's key numbers in a 3-column grid.
import { compact, money } from "../../lib/format";
import { fmtCap } from "../live/FinancialsPanel";

export default function StatsGrid({ quote }) {
  if (!quote) return null;
  const stats = [
    ["Open", money(quote.open)],
    ["High", money(quote.high)],
    ["Low", money(quote.low)],
    ["Prev close", money(quote.prev_close)],
    ["Volume", compact(quote.volume)],
    ["Market cap", fmtCap(quote.mkt_cap)],
  ];
  return (
    <section className="sb-sp__section" aria-labelledby="sb-stats-h">
      <h2 id="sb-stats-h" className="sb-sp__h">Stats</h2>
      <dl className="sb-stats">
        {stats.map(([label, value]) => (
          <div key={label} className="sb-stats__item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
