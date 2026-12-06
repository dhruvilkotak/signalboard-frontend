// pages/stock/ChartSection.jsx — on the stock page: a simple line chart
// (TradingView Symbol Overview) with range buttons, and "Advanced chart",
// which opens the full TradingView chart (candles, indicators, intervals).
// ChartFrame/ChartControls are that advanced chart.
import { useState } from "react";
import { CandlestickChart, Maximize2 } from "lucide-react";
import TradingViewWidget from "../../components/TradingViewWidget";
import { CHART_STYLES, INTERVALS } from "../../features/quotes/chartOptions";
import { SIMPLE_RANGES, simpleChartConfig, tvChart } from "../../features/quotes/tradingview";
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

export default function ChartSection({ symbol, ex, up = true, onExpand }) {
  const [range, setRange] = useState("1D");
  return (
    <section className="sb-sp__chart" aria-label="Chart">
      <div className="sb-sp__simple">
        <TradingViewWidget key={`${symbol}-${ex}-${up}-${range}`} name="symbol-overview"
                           config={simpleChartConfig(symbol, ex, up, range)} label={`${symbol} price chart`} />
      </div>
      <div className="sb-sp__ranges" role="group" aria-label="Chart range">
        {SIMPLE_RANGES.map(([val, label]) => (
          <button key={val} type="button" aria-pressed={range === val}
                  className={cx("sb-seg", range === val && "is-on")} onClick={() => setRange(val)}>{label}</button>
        ))}
      </div>
      <button type="button" className="sb-sp__advanced" onClick={onExpand}>
        <CandlestickChart size={16} aria-hidden /> Advanced chart
      </button>
    </section>
  );
}
