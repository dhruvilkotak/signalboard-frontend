// features/portfolio/tradeHistory.js — pure trade-history helpers shared by
// the desktop history table and the phone Portfolio page: filters, stats,
// daily realized P&L, trigger names, CSV export.

const round2 = (n) => Math.round(n * 100) / 100;
const fmt = (n, d = 2) => (n ?? 0).toFixed(d);
export const fmtDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
};
export const fmtDay = (iso) => (iso ? new Date(iso).toLocaleDateString() : "—");

export const STOP_TRIGGERS = ["stop_loss", "trailing_stop", "hard_stop", "sell_signal"];

export const HISTORY_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "BUY", label: "Buys" },
  { id: "SELL", label: "Sells" },
  { id: "AUTO", label: "Auto" },
  { id: "STOP", label: "Stops" },
  { id: "MANUAL", label: "Manual" },
];

export function filterTrades(trades, filter) {
  switch (filter) {
    case "BUY": return trades.filter((t) => t.action === "BUY");
    case "SELL": return trades.filter((t) => t.action === "SELL");
    case "AUTO": return trades.filter((t) => t.trigger === "auto");
    case "STOP": return trades.filter((t) => STOP_TRIGGERS.includes(t.trigger));
    case "MANUAL": return trades.filter((t) => t.trigger === "manual");
    default: return trades;
  }
}

/** Totals over closed (sold) trades. */
export function tradeStats(trades) {
  const sells = trades.filter((t) => t.action === "SELL" && t.pnl != null);
  const winners = sells.filter((t) => t.pnl >= 0);
  const realized = round2(sells.reduce((s, t) => s + (t.pnl ?? 0), 0));
  return {
    total: trades.length,
    closed: sells.length,
    winRate: sells.length ? Math.round((winners.length / sells.length) * 100) : 0,
    realized,
    avg: sells.length ? round2(realized / sells.length) : 0,
  };
}

/** Realized P&L per day for the most recent `days` days that had sells. */
export function dailyPnl(trades, days = 10) {
  const map = {};
  for (const t of trades) {
    if (t.action !== "SELL" || t.pnl == null) continue;
    const day = fmtDay(t.timestamp);
    if (!map[day]) map[day] = { day, pnl: 0, trades: 0, ts: new Date(t.timestamp).getTime() };
    map[day].pnl = round2(map[day].pnl + t.pnl);
    map[day].trades += 1;
  }
  return Object.values(map).sort((a, b) => b.ts - a.ts).slice(0, days);
}

export function triggerLabel(trigger) {
  switch (trigger) {
    case "trailing_stop": return "② Trailing stop";
    case "hard_stop": return "③ Hard stop-loss";
    case "sell_signal": return "① SELL signal";
    case "stop_strategy": return "■ Strategy stopped";
    case "auto": return "auto";
    case "manual": return "manual";
    default: return trigger ?? "auto";
  }
}

/** Buy price mentioned in a sell's reason, e.g. "...bought $85.69...". */
export function parseBuyPrice(reason) {
  if (!reason) return null;
  const m = reason.match(/bought \$?([\d.]+)/i);
  return m ? parseFloat(m[1]) : null;
}

// ── CSV ──────────────────────────────────────────────────────────────────────
export const TRADE_COLS = [
  { label: "Date", get: (r) => fmtDateTime(r.timestamp) },
  { label: "Symbol", get: (r) => r.symbol },
  { label: "Action", get: (r) => r.action },
  { label: "Shares", get: (r) => fmt(r.shares, 4) },
  { label: "Price", get: (r) => fmt(r.price) },
  { label: "Total", get: (r) => fmt(r.total) },
  { label: "P&L", get: (r) => (r.pnl != null ? fmt(r.pnl) : "") },
  { label: "P&L %", get: (r) => (r.pnl_pct != null ? fmt(r.pnl_pct) : "") },
  { label: "Trigger", get: (r) => r.trigger ?? "" },
  { label: "Balance", get: (r) => fmt(r.balance_after) },
  { label: "Reason", get: (r) => r.reason ?? "" },
];

export const TX_COLS = [
  { label: "Date", get: (r) => fmtDay(r.timestamp) },
  { label: "Type", get: (r) => r.type },
  { label: "Amount", get: (r) => fmt(r.amount) },
  { label: "Balance Before", get: (r) => fmt(r.balance_before) },
  { label: "Balance After", get: (r) => fmt(r.balance_after) },
  { label: "Notes", get: (r) => r.notes ?? "" },
];

/** RFC 4180: quote values with commas, quotes or line breaks; double quotes inside. */
const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(rows, columns) {
  const header = columns.map((c) => csvCell(c.label)).join(",");
  const body = rows.map((r) => columns.map((c) => csvCell(c.get(r))).join(",")).join("\n");
  return `${header}\n${body}`;
}

export function downloadCSV(content, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const csvName = (what) => `signalboard_${what}_${new Date().toISOString().slice(0, 10)}.csv`;
