import { describe, expect, it } from "vitest";
import { changeBetween, chartGeometry, nearestIndex, rangeChange, visibleRanges, withLivePoint } from "./valueHistory";

const NOW = new Date(2026, 11, 4, 15, 0).getTime();   // Dec 4 2026, local
const ids = (r) => r.map((x) => x.id);

describe("account value history", () => {
  it("1Y and 5Y appear only once there's history for them", () => {
    expect(ids(visibleRanges(undefined, NOW))).toEqual(["1W", "1M", "3M", "YTD", "ALL"]);
    expect(ids(visibleRanges("2026-11-01", NOW))).toEqual(["1W", "1M", "3M", "YTD", "ALL"]);
    expect(ids(visibleRanges("2026-06-01", NOW))).toEqual(["1W", "1M", "3M", "YTD", "1Y", "ALL"]);
    expect(ids(visibleRanges("2025-06-01", NOW))).toEqual(["1W", "1M", "3M", "YTD", "1Y", "5Y", "ALL"]);
  });

  it("adds today's live value (replacing a closed point for today)", () => {
    const pts = [{ date: "2026-12-03", value: 10600, deposits: 10000 }, { date: "2026-12-04", value: 1, deposits: 1 }];
    const out = withLivePoint(pts, { value: 10660, deposits: 10000 }, NOW);
    expect(out).toEqual([pts[0], { date: "2026-12-04", value: 10660, deposits: 10000, live: true }]);
    expect(withLivePoint(pts, { value: NaN }, NOW)).toBe(pts);
  });

  it("range change ignores money added, counts only gains", () => {
    const pts = [
      { date: "a", value: 10000, deposits: 10000 },
      { date: "b", value: 15500, deposits: 15000 },   // deposited 5,000 more, gained 500
    ];
    expect(rangeChange(pts)).toEqual({ amount: 500, pct: 5 });
    expect(rangeChange(pts.slice(0, 1))).toBeNull();
    // a deposit in between is not a gain
    expect(changeBetween({ value: 10000, deposits: 10000 }, { value: 11100, deposits: 11000 }))
      .toEqual({ amount: 100, pct: 1 });
  });

  it("geometry keeps the baseline in view and maps the line", () => {
    const g = chartGeometry([{ value: 10500, deposits: 10400 }, { value: 11000, deposits: 10400 }], { width: 100, height: 106, pad: 3 });
    expect(g.xs).toEqual([0, 100]);
    expect(g.baseY).toBeCloseTo(103);          // nearby deposits = lowest -> bottom
    expect(g.ys[1]).toBeCloseTo(3);            // highest -> top
    expect(g.path.startsWith("M0.0,")).toBe(true);
    expect(chartGeometry([], { width: 1, height: 1 })).toBeNull();
  });

  it("far-away baseline is left out so the line uses the full height", () => {
    const g = chartGeometry([{ value: 10600, deposits: 10000 }, { value: 10700, deposits: 10000 }], { width: 100, height: 106, pad: 3 });
    expect(g.baseY).toBeNull();
    expect(g.above).toBe(true);
    expect(g.ys).toEqual([103, 3]);
  });

  it("nearest point for drag", () => {
    expect(nearestIndex([0, 50, 100], 70)).toBe(1);
    expect(nearestIndex([0, 50, 100], 90)).toBe(2);
  });
});
