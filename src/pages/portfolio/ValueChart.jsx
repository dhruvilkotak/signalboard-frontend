// pages/portfolio/ValueChart.jsx — account value as a line over a dashed
// "what you put in" baseline: green above it, red below. Drag (or hover) to
// read any day; `onScrub(index|null)` reports which point is under the finger.
import { useId, useRef, useState } from "react";
import { chartGeometry, nearestIndex } from "../../features/portfolio/valueHistory";

const W = 360;
const H = 180;

export default function ValueChart({ points, onScrub }) {
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);
  const id = useId().replace(/:/g, "");
  const g = chartGeometry(points, { width: W, height: H });
  if (!g) return null;

  const pick = (e) => {
    const box = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const i = nearestIndex(g.xs, x);
    setActive(i); onScrub?.(i);
  };
  const end = () => { setActive(null); onScrub?.(null); };
  // where the baseline cuts the gradient; off-chart baseline -> one colour
  const split = g.baseY == null ? (g.above ? 1 : 0) : Math.min(1, Math.max(0, g.baseY / H));

  return (
    <svg ref={svgRef} className="sb-vc" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
         role="img" aria-label="Account value over time"
         onPointerDown={pick} onPointerMove={(e) => (e.buttons || e.pointerType === "mouse") && pick(e)}
         onPointerUp={(e) => e.pointerType !== "mouse" && end()} onPointerLeave={end} onPointerCancel={end}>
      <defs>
        <linearGradient id={`sb-vc-${id}`} x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset={split} stopColor="var(--sb-up)" />
          <stop offset={split} stopColor="var(--sb-down)" />
        </linearGradient>
      </defs>
      {g.baseY != null && <line className="sb-vc__base" x1="0" x2={W} y1={g.baseY} y2={g.baseY} />}
      <path className="sb-vc__line" d={g.path} stroke={`url(#sb-vc-${id})`} vectorEffect="non-scaling-stroke" />
      {active != null && (
        <>
          <line className="sb-vc__cursor" x1={g.xs[active]} x2={g.xs[active]} y1="0" y2={H} vectorEffect="non-scaling-stroke" />
          <circle className="sb-vc__dot" cx={g.xs[active]} cy={g.ys[active]} r="4" />
        </>
      )}
      {points.length === 1 && <circle className="sb-vc__dot" cx={g.xs[0]} cy={g.ys[0]} r="4" />}
    </svg>
  );
}
