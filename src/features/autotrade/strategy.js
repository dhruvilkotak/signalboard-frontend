// features/autotrade/strategy.js — pure helpers for Auto-trade (no React).
// Same maths as the desktop Auto-Trader cards.

/** running | paused | off (not started) */
export const strategyStatus = (data) =>
  !data?.allocation ? "off" : data.allocation.is_paused ? "paused" : "running";

export const STATUS = {
  running: { label: "Running", tone: "up" },
  paused: { label: "Paused", tone: "amber" },
  off: { label: "Not started", tone: "neutral" },
};

export const RISK_LABEL = { LOW: "Low risk", MEDIUM: "Medium risk", HIGH: "High risk" };
export const RISK_TONE = { LOW: "up", MEDIUM: "amber", HIGH: "down" };

const ORDER = { running: 0, paused: 1, off: 2 };

/** [key, data] pairs: running first, then paused, then not started. */
export const sortedStrategies = (strategies = {}) =>
  Object.entries(strategies).sort(([, a], [, b]) => ORDER[strategyStatus(a)] - ORDER[strategyStatus(b)]);

/** Everything in strategies: value, money put in, P&L. */
export function strategiesTotal(strategies = {}) {
  let value = 0, allocated = 0, active = 0;
  for (const s of Object.values(strategies)) {
    if (!s?.allocation) continue;
    active += 1;
    value += s.allocation.total_value ?? 0;
    allocated += s.allocation.allocated ?? 0;
  }
  const pnl = value - allocated;
  return { value, allocated, pnl, pnlPct: allocated ? (pnl / allocated) * 100 : 0, active };
}

const pct = (x) => `${Math.round((x ?? 0) * 100)}%`;

/** The strategy's rules as label/value pairs. */
export const strategyRules = (cfg = {}) => [
  ["Risk", RISK_LABEL[cfg.risk_level] || cfg.risk_level || "—"],
  ["Per trade", cfg.position_pct != null ? `${pct(cfg.position_pct)} of the strategy` : "—"],
  ["Stop-loss", cfg.stop_loss_default != null ? `${cfg.stop_loss_default}%` : "—"],
  ["Signals used", cfg.min_confidence ? `${cfg.min_confidence[0]}${cfg.min_confidence.slice(1).toLowerCase()} confidence and up` : "—"],
  ["Cash kept aside", pct(cfg.cash_reserve_pct)],
];

/** Live price for a position: quote if we have one, else the server's. */
export function livePrice(pos, prices = {}) {
  const q = prices[pos.symbol];
  const p = typeof q === "object" ? q?.price : q;
  return p ?? pos.current_price ?? pos.buy_price ?? 0;
}

/**
 * One position at the live price: value, P&L and the three sell triggers.
 * Sells on the first of: a SELL signal, the trailing stop (stop % below the
 * peak), or the hard stop (stop % below the buy price).
 */
export function positionView(pos, prices = {}) {
  const price = livePrice(pos, prices);
  const shares = pos.shares ?? 0;
  const buy = pos.buy_price ?? 0;
  const value = price * shares;
  const pnl = buy > 0 ? value - buy * shares : pos.unrealized_pnl ?? 0;
  const pnlPct = buy > 0 ? ((price - buy) / buy) * 100 : pos.unrealized_pnl_pct ?? 0;
  const peak = pos.trailing_high ?? Math.max(price, buy);
  const stopPct = pos.stop_loss_pct ?? 8;
  const trail = +(peak * (1 - stopPct / 100)).toFixed(2);
  const hard = pos.stop_loss_price ?? +(buy * (1 - stopPct / 100)).toFixed(2);
  const range = peak - hard;
  const marker = range > 0 ? Math.max(0, Math.min(100, ((price - hard) / range) * 100)) : 100;
  const trigger = price <= hard ? "hard" : price <= trail ? "trail" : null;
  // The line shown in the list: the higher of the two stops is hit first.
  const sellsBelow = Math.max(trail, hard);
  return { price, shares, buy, value, pnl, pnlPct, peak, stopPct, trail, hard, marker, trigger,
           sellsBelow, target: pos.target_price || null, trailing: peak > buy };
}

/** Quick amounts for the Add sheet (only those you can afford). */
export const addAmounts = (cash) => [100, 500, 1000, 2500].filter((v) => v <= cash);

/** Allocate / reduce amount check. */
export function amountCheck(value, max) {
  const amount = parseFloat(value) || 0;
  return { amount, valid: amount > 0 && amount <= max, over: amount > max ? amount - max : 0 };
}

/** Money moves for a strategy, in words. */
export const MOVE_LABEL = {
  allocate: "Started with", add_more: "Added", reduce: "Moved back",
  stop_withdraw: "Stopped · returned", strategy_paused: "Paused", strategy_resumed: "Resumed",
};

/** Trades and money moves in one list, newest first. */
export function activityFeed(trades = [], moves = []) {
  const items = [
    ...trades.map((t) => ({ kind: "trade", at: t.timestamp, t })),
    ...moves.map((m) => ({ kind: "move", at: m.timestamp, m })),
  ];
  return items.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
}
