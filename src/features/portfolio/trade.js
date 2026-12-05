// features/portfolio/trade.js — pure buy/sell math and messages for manual
// (paper) trades. Moved out of PortfolioTab so phones and desktop agree.

/** Buy by dollars ("usd") or shares. */
export function buyEstimate({ mode, value, price, cash }) {
  const n = parseFloat(value) || 0;
  const shares = mode === "usd" ? (price > 0 ? n / price : null) : n;
  const cost = mode === "usd" ? n : n * price;
  const overBudget = cost > cash;
  return { amount: n, shares, cost, overBudget, over: overBudget ? cost - cash : 0, valid: n > 0 && !overBudget };
}

/** Sell everything ("all") or some shares ("partial"). */
export function sellEstimate({ mode, value, held, avgBuy, price }) {
  const n = parseFloat(value) || 0;
  const shares = mode === "all" ? held : n;
  const tooMany = mode === "partial" && n > held;
  return {
    shares,
    proceeds: shares * price,
    pnl: shares * (price - (avgBuy ?? price)),
    tooMany,
    valid: mode === "all" ? held > 0 : n > 0 && !tooMany,
  };
}

/** Same wording as before, including the MARKET_CLOSED detail from the API. */
export function tradeErrorMessage(e, side) {
  const detail = e?.detail ?? e;
  if (detail?.code === "MARKET_CLOSED") return `Market closed — ${detail.message ?? "try again during trading hours"}`;
  return e?.message ?? `${side === "buy" ? "Buy" : "Sell"} failed`;
}

/** Quick-pick dollar amounts that fit your cash. */
export const quickAmounts = (cash) => [50, 100, 250, 500].filter((v) => v <= cash);
