// ui/Sparkline.jsx — tiny price line. Green when up on the day, red when down,
// with a faint dotted line at the previous close.
import { direction } from "../lib/format";
import "./Sparkline.css";

export default function Sparkline({ points, baseline, change, width = 64, height = 28 }) {
  const data = (points || []).filter((v) => Number.isFinite(v));
  if (data.length < 2) return <span className="sb-spark sb-spark--empty" style={{ width, height }} aria-hidden />;

  const values = Number.isFinite(baseline) ? [...data, baseline] : data;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 2;
  const x = (i) => (i / (data.length - 1)) * width;
  const y = (v) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const line = data.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

  return (
    <svg className={`sb-spark sb-spark--${direction(change)}`} width={width} height={height}
         viewBox={`0 0 ${width} ${height}`} aria-hidden>
      {Number.isFinite(baseline) && (
        <line className="sb-spark__base" x1="0" x2={width} y1={y(baseline)} y2={y(baseline)} />
      )}
      <polyline className="sb-spark__line" points={line} />
    </svg>
  );
}
