// pages/stock/ChartSection.jsx — the TradingView chart sized for phones,
// with interval and style chips. "Full screen" gives it the whole screen.
import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { CHART_STYLES, INTERVALS } from "../../features/quotes/chartOptions";
import { tvChart } from "../../features/quotes/tradingview";
import { cx } from "../../ui";

export function ChartControls({ interval, setInterval, chartStyle, setChartStyle, onExpand }) {
  return (
    <div className="sb-chartctl">
      <div className="sb-chartctl__scroll" role="group" aria-label="Chart interval">
        {INTERVALS.map(([val, label]) => (
          <button key={val} type="button" aria-pressed={interval === val}
                  className={cx("sb-seg", interval === val && "is-on")} onClick={() => setInterval(val)}>{label}</button>
        ))}
      </div>
      <div className="sb-chartctl__styles" role="group" aria-label="Chart style">
        {CHART_STYLES.map(([val, icon, name]) => (
          <button key={val} type="button" aria-pressed={chartStyle === val} aria-label={name}
                  className={cx("sb-seg", chartStyle === val && "is-on")} onClick={() => setChartStyle(val)}>{icon}</button>
        ))}
        {onExpand && (
          <button type="button" className="sb-seg" onClick={onExpand} aria-label="Full screen chart">
            <Maximize2 size={14} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

export function ChartFrame({ symbol, ex, interval, chartStyle, height }) {
  return (
    <iframe
      key={`chart-${symbol}-${ex}-${interval}-${chartStyle}`}
      title={`${symbol} chart`}
      className="sb-chartframe"
      src={tvChart(symbol, ex, interval, chartStyle)}
      width="100%"
      height={height}
    />
  );
}

/** Chart + controls; keeps interval/style so full screen opens the same view. */
export function useChartState() {
  const [interval, setInterval] = useState("D");
  const [chartStyle, setChartStyle] = useState("1");
  return { interval, setInterval, chartStyle, setChartStyle };
}

export default function ChartSection({ symbol, ex, chart, onExpand }) {
  return (
    <section className="sb-sp__chart" aria-label="Chart">
      <ChartFrame symbol={symbol} ex={ex} interval={chart.interval} chartStyle={chart.chartStyle} height={360} />
      <ChartControls {...chart} onExpand={onExpand} />
    </section>
  );
}
