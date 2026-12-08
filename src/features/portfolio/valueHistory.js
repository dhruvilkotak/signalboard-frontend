// features/portfolio/valueHistory.js — pure helpers for the account-value
// line chart (daily points from /api/portfolio/history + today's live value).

export const CHART_RANGES = [
  { id: "1W", label: "1W" }, { id: "1M", label: "1M" }, { id: "3M", label: "3M" },
  { id: "YTD", label: "YTD" }, { id: "1Y", label: "1Y" }, { id: "5Y", label: "5Y" }, { id: "ALL", label: "All" },
];

const DAY = 86_400_000;
const isoToday = (now) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Ranges worth showing: 1Y once history is over 3 months old, 5Y once it's
 * over a year (otherwise they'd draw the same line as All).
 */
export function visibleRanges(historySince, now = Date.now()) {
  const ageDays = historySince ? (now - new Date(`${historySince}T00:00:00`).getTime()) / DAY : 0;
  return CHART_RANGES.filter((r) => (r.id === "1Y" ? ageDays > 92 : r.id === "5Y" ? ageDays > 366 : true));
}

/** Closed days plus today's live point (replacing today's if it's there). */
export function withLivePoint(points, live, now = Date.now()) {
  if (!live || !Number.isFinite(live.value)) return points;
  const today = isoToday(now);
  const rest = points.filter((p) => p.date !== today);
  return [...rest, { date: today, value: live.value, deposits: live.deposits, live: true }];
}

/**
 * Change from point a to point b, ignoring money you added or took out in
 * between (a deposit isn't a gain). % is of the value at a.
 */
export function changeBetween(a, b) {
  const gain = (b.value - b.deposits) - (a.value - a.deposits);
  return { amount: gain, pct: a.value ? (gain / a.value) * 100 : 0 };
}

/** Change over the whole range (first point -> last). */
export function rangeChange(points) {
  if (points.length < 2) return null;
  return changeBetween(points[0], points[points.length - 1]);
}

/**
 * SVG geometry: x by index, y scaled to the values. The deposits baseline is
 * kept in view only when it's near the line (within half the line's range);
 * otherwise baseY is null and the whole line is one colour.
 */
export function chartGeometry(points, { width, height, pad = 6 }) {
  if (!points.length) return null;
  const base = points[points.length - 1].deposits;
  const values = points.map((p) => p.value);
  const vLo = Math.min(...values);
  const vHi = Math.max(...values);
  const near = Number.isFinite(base) && base >= vLo - (vHi - vLo) / 2 && base <= vHi + (vHi - vLo) / 2;
  const lo = near ? Math.min(vLo, base) : vLo;
  const hi = near ? Math.max(vHi, base) : vHi;
  const span = hi - lo || Math.max(1, Math.abs(hi) * 0.01);
  const x = (i) => (points.length === 1 ? width / 2 : (i / (points.length - 1)) * width);
  const y = (v) => pad + (1 - (v - lo) / span) * (height - pad * 2);
  return {
    xs: points.map((_, i) => x(i)),
    ys: values.map(y),
    baseY: near ? y(base) : null,
    above: values[values.length - 1] >= base,
    path: values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(""),
  };
}

/** Index of the point nearest to x (for drag-to-read). */
export function nearestIndex(xs, x) {
  let best = 0;
  for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
  return best;
}

export const prettyDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
