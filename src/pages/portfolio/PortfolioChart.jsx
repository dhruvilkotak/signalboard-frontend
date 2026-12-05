// pages/portfolio/PortfolioChart.jsx — header numbers + account-value line +
// range chips. While you drag, the numbers show that day instead.
import { useState } from "react";
import { usePortfolioHistory } from "../../features/portfolio/usePortfolioHistory";
import { prettyDate, rangeChange, visibleRanges, withLivePoint } from "../../features/portfolio/valueHistory";
import { money } from "../../lib/format";
import { Change, Skeleton, cx } from "../../ui";
import ValueChart from "./ValueChart";
import "./PortfolioChart.css";

const RANGE_WORDS = { "1W": "Past week", "1M": "Past month", "3M": "Past 3 months", YTD: "This year",
                      "1Y": "Past year", "5Y": "Past 5 years", ALL: "All time" };

export default function PortfolioChart({ total, deposits, allTime, allTimePct, today, todayPct, historySince }) {
  const [range, setRange] = useState("1M");
  const [scrub, setScrub] = useState(null);
  const hist = usePortfolioHistory(range);
  const points = withLivePoint(hist.points, { value: total, deposits });
  const change = rangeChange(points);
  const at = scrub != null ? points[scrub] : null;

  return (
    <section className="sb-pc" aria-label="Account value">
      <p className="sb-pt__total">{money(at ? at.value : total)}</p>
      {at ? (
        <p className="sb-pt__line">
          <Change amount={at.value - at.deposits} pct={at.deposits ? ((at.value - at.deposits) / at.deposits) * 100 : 0} />
          {" "}<span>{at.live ? "Now" : prettyDate(at.date)} · vs. deposits</span>
        </p>
      ) : (
        <>
          <p className="sb-pt__line"><Change amount={allTime} pct={allTimePct} /> <span>All time</span></p>
          {today != null && <p className="sb-pt__line"><Change amount={today} pct={todayPct} /> <span>Today</span></p>}
          {change && range !== "ALL" && (
            <p className="sb-pt__line"><Change amount={change.amount} pct={change.pct} /> <span>{RANGE_WORDS[range]}</span></p>
          )}
        </>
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
