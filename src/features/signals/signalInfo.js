// features/signals/signalInfo.js — pure helpers for AI signals.
// Moved out of SignalTab / InsiderActivity so phones and desktop share them.

/** Age, time left, stale (>2h old in market hours) and session label. */
export function cacheStatus(signal, nowMs = Date.now()) {
  if (!signal?.generated_at || !signal?.expires_at) return null;
  try {
    const gen = new Date(signal.generated_at);
    const exp = new Date(signal.expires_at);
    const ageMs = nowMs - gen.getTime();
    const leftMs = exp.getTime() - nowMs;
    if (Number.isNaN(ageMs) || Number.isNaN(leftMs)) return null;

    const ageStr = ageMs < 60000
      ? "just now"
      : ageMs < 3600000
      ? `${Math.floor(ageMs / 60000)}m ago`
      : `${Math.floor(ageMs / 3600000)}h ${Math.floor((ageMs % 3600000) / 60000)}m ago`;

    const leftStr = leftMs <= 0
      ? "expired"
      : leftMs < 3600000
      ? `${Math.floor(leftMs / 60000)}m`
      : `${Math.floor(leftMs / 3600000)}h`;

    const etHour = new Date(new Date(nowMs).toLocaleString("en-US", { timeZone: "America/New_York" })).getHours();
    const isMarketHours = etHour >= 9 && etHour < 16;
    const isStale = isMarketHours && ageMs > 7200000;

    const session = signal.session || "";
    const sessionLabel = {
      pre_market: "Pre-Market",
      market: "Market Hours",
      post_market: "Post-Market",
      closed: "After Hours",
      on_demand: "On Demand",
    }[session] || session;

    return { ageStr, leftStr, expired: leftMs <= 0, isStale, sessionLabel };
  } catch { return null; }
}

/** "Mon, Dec 8 (3 days)" for a weekly quota reset, or null. */
export function resetLabel(quota, nowMs = Date.now()) {
  if (!quota?.resets_at) return null;
  const d = new Date(quota.resets_at);
  const days = Math.max(1, Math.ceil((d.getTime() - nowMs) / 86400000));
  return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} (${days} day${days === 1 ? "" : "s"})`;
}

/** Chart points from "now" through the 1W / 2W / 1M / 3M targets. */
export function predictionPoints(current, targets) {
  if (!current || !targets) return [];
  return [
    { label: "Now", price: current },
    targets.week1  ? { label: "1W", price: targets.week1 } : null,
    targets.week2  ? { label: "2W", price: targets.week2 } : null,
    targets.month1 ? { label: "1M", price: targets.month1 } : null,
    targets.month3 ? { label: "3M", price: targets.month3 } : null,
  ].filter(Boolean);
}

/** $1.23M · $450K · $900 */
export function fmtMoneyShort(n) {
  if (!n) return "—";
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
  return `$${n}`;
}

/** Filing date ("Dec 2, 2026") or date + time when the value has one. */
export function fmtFilingDate(v) {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  const hasTime = typeof v === "string" && v.includes("T");
  return hasTime
    ? d.toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })
    // date-only values ("2026-11-20") are UTC midnight: format in UTC so US
    // time zones don't show the day before
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}
