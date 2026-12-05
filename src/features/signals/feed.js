// features/signals/feed.js — pure helpers for the signal feed (no React).

/** The signal a row is filed under: the latest call if it changed since. */
export const currentType = (sig) => (sig?.current_signal || sig?.signal || "").toUpperCase();

/** The signal as it was made (what the card shows). */
export const madeType = (sig) => (sig?.signal || "HOLD").toUpperCase();

export const newestFirst = (list = []) =>
  [...list].sort((a, b) => (b.generated_at || "").localeCompare(a.generated_at || ""));

export const FEED_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "BUY", label: "Buy" },
  { id: "SELL", label: "Sell" },
];

export const filterFeed = (feed, type) =>
  !type || type === "ALL" ? feed : feed.filter((s) => currentType(s) === type);

/** Buy/sell counts and the overall lean of the feed. */
export function feedMood(feed = []) {
  const buys = feed.filter((s) => currentType(s) === "BUY").length;
  const sells = feed.filter((s) => currentType(s) === "SELL").length;
  const label = buys > sells ? "Bullish" : sells > buys ? "Bearish" : "Neutral";
  return { buys, sells, label };
}

/** "45s ago", "12m ago", "3h ago", then a short date. */
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return "";
  const s = (now - new Date(iso).getTime()) / 1000;
  if (s < 60) return `${Math.max(0, Math.floor(s))}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : "");

/** "market_open" -> "Market open". */
export const sessionLabel = (session) => cap((session || "").replace(/_/g, " "));

/** "High", "Medium", "Low" from HIGH/MEDIUM/LOW. */
export const levelLabel = (level) => cap(level);
