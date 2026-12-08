// pages/portfolio/PortfolioChart.jsx — total + today's change, account-value line +
// range chips. While you touch the line, the total shows that day's value and the
// line under it shows the change from the start of the range to that day.
import { useState } from "react";
import { usePortfolioHistory } from "../../features/portfolio/usePortfolioHistory";
import { changeBetween, prettyDate, visibleRanges, withLivePoint } from "../../features/portfolio/valueHistory";
import { money } from "../../lib/format";
import { Change, Skeleton, cx } from "../../ui";
import ValueChart from "./ValueChart";
import "./PortfolioChart.css";

export default function PortfolioChart({ total, deposits, today, todayPct, historySince }) {
  const [range, setRange] = useState("1M");
  const [scrub, setScrub] = useState(null);
  const hist = usePortfolioHistory(range);
  const points = withLivePoint(hist.points, { value: total, deposits });
  const at = scrub != null ? points[scrub] : null;
  const atChange = at ? changeBetween(points[0], at) : null;

  return (
    <section className="sb-pc" aria-label="Account value">
      <p className="sb-pt__total">{money(at ? at.value : total)}</p>
      {at ? (
        <p className="sb-pt__line">
          <Change amount={atChange.amount} pct={atChange.pct} />
          {" "}<span>{at.live ? "Now" : prettyDate(at.date)}</span>
        </p>
      ) : today != null && (
        <p className="sb-pt__line"><Change amount={today} pct={todayPct} /> <span>Today</span></p>
      )}

      <div className="sb-pc__chart">
        {hist.loading && !hist.points.length ? <Skeleton height={180} radius={12} /> : <ValueChart points={points} onScrub={setScrub} />}
      </div>
      <p className="sb-pc__note">
        {!historySince
          ? "Your daily chart starts after today’s market close."
          : hist.error ? "Couldn’t load history; showing today only."
          : `Dashed line = what you put in (${money(deposits)}), shown when it’s in range · daily since ${prettyDate(historySince)}`}
      </p>

      <div className="sb-pc__ranges" role="group" aria-label="Chart range">
        {visibleRanges(historySince).map((r) => (
          <button key={r.id} type="button" aria-pressed={range === r.id}
                  className={cx("sb-pc__range", range === r.id && "is-on")} onClick={() => setRange(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
    </section>
  );
}
