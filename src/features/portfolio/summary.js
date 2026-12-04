// features/portfolio/summary.js — pure numbers for the Home portfolio card,
// from /api/portfolio/overview plus live quotes.

/** Every held position: your own (manual) and the ones Auto-trade holds. */
export function allPositions(overview) {
  const manual = (overview?.manual?.positions ?? []).map((p) => ({ ...p, source: "manual" }));
  const auto = Object.values(overview?.strategies ?? {})
    .flatMap((s) => (s?.positions ?? []).map((p) => ({ ...p, source: "auto" })));
  return [...manual, ...auto];
}

/**
 * total, all-time and today's change, and where the money sits.
 * Today = Σ shares × today's price change for everything held (cash doesn't move).
 */
export function portfolioSummary(overview, prices = {}) {
  if (!overview?.summary) return null;
  const s = overview.summary;
  const total = s.total_value ?? 0;
  const deposited = s.total_deposited ?? 0;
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
    cash: s.available_cash ?? 0,
    stocks: s.manual_value ?? overview.manual?.total_value ?? 0,
    auto: s.strategy_value ?? 0,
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
