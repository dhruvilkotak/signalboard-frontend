// features/portfolio/summary.js — pure numbers for the Home portfolio card,
// from /api/portfolio/overview plus live quotes.

/** Every held position: your own (manual) and the ones Auto-trade holds. */
export function allPositions(overview) {
  const manual = (overview?.manual?.positions ?? []).map((p) => ({ ...p, source: "manual" }));
  const auto = Object.values(overview?.strategies ?? {})
    .flatMap((s) => (s?.positions ?? []).map((p) => ({ ...p, source: "auto" })));
  return [...manual, ...auto];
}

const livePrice = (p, prices) => prices[p.symbol]?.price ?? p.current_price ?? 0;
const liveValue = (p, prices) =>
  prices[p.symbol]?.price != null ? prices[p.symbol].price * (p.shares ?? 0) : p.current_value ?? livePrice(p, prices) * (p.shares ?? 0);

/**
 * total, all-time and today's change, and where the money sits — all at live
 * prices (so the totals match the rows). Falls back to the server's stored
 * values for anything without a quote yet.
 * Today = Σ shares × today's price change for everything held (cash doesn't move).
 */
export function portfolioSummary(overview, prices = {}) {
  if (!overview?.summary) return null;
  const s = overview.summary;
  const cash = s.available_cash ?? 0;
  const deposited = (s.total_deposited ?? 0) - (s.total_withdrawn ?? 0);

  const stocks = (overview.manual?.positions ?? []).reduce((a, p) => a + liveValue(p, prices), 0);
  const auto = Object.values(overview.strategies ?? {}).reduce((a, st) => {
    if (!st?.allocation) return a;
    const held = (st.positions ?? []).reduce((b, p) => b + liveValue(p, prices), 0);
    return a + (st.allocation.cash_in_strategy ?? 0) + held;
  }, 0);
  const hasPositions = allPositions(overview).length > 0 || Object.values(overview.strategies ?? {}).some((x) => x?.allocation);
  const total = hasPositions ? cash + stocks + auto : s.total_value ?? cash;
  const allTime = deposited ? total - deposited : 0;

  let today = 0;
  let todayKnown = false;
  for (const p of allPositions(overview)) {
    const q = prices[p.symbol];
    if (q && Number.isFinite(q.change_amt)) { today += (p.shares ?? 0) * q.change_amt; todayKnown = true; }
  }
  const start = total - today;

  return {
    total,
    allTime,
    allTimePct: deposited ? (allTime / deposited) * 100 : 0,
    today: todayKnown ? today : null,
    todayPct: todayKnown && start ? (today / start) * 100 : null,
    cash,
    stocks,
    auto,
  };
}

/** Your own stocks for the "Your stocks" list, biggest first. */
export function holdings(overview, prices = {}) {
  return (overview?.manual?.positions ?? [])
    .map((p) => {
      const q = prices[p.symbol];
      const price = q?.price ?? p.current_price ?? 0;
      return {
        symbol: p.symbol,
        name: q?.name,
        shares: p.shares,
        value: price * p.shares,
        changePct: q?.change_pct ?? null,
        spark: q?.spark,
        prevClose: q?.prev_close,
      };
    })
    .sort((a, b) => b.value - a.value);
}

/** Symbols you hold, to fetch quotes for. */
export const heldSymbols = (overview) => [...new Set(allPositions(overview).map((p) => p.symbol))];
