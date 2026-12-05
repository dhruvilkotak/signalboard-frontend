// features/portfolio/useManualTrading.js — your paper portfolio for one
// symbol plus buy/sell. Moved out of PortfolioTab with the same behaviour:
// reloads after a trade; result message clears after 5 s.
import { useCallback, useEffect, useRef, useState } from "react";
import { getPortfolioOverview, manualBuy, manualSell } from "../../lib/api";
import { tradeErrorMessage } from "./trade";

export const RESULT_MS = 5000;

export function useManualTrading(symbol, currentPrice) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trading, setTrading] = useState(false);
  const [result, setResult] = useState(null);
  const timer = useRef(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setOverview(await getPortfolioOverview()); }
    catch { setError("Could not load portfolio"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [symbol, load]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const showResult = (r) => {
    setResult(r);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(null), RESULT_MS);
  };

  async function run(side, call, okMsg) {
    setTrading(true);
    try {
      const res = await call();
      if (res.status === "executed") { showResult({ type: "ok", msg: okMsg }); await load(); return true; }
      showResult({ type: "err", msg: res.reason ?? `${side === "buy" ? "Buy" : "Sell"} failed` });
    } catch (e) {
      showResult({ type: "err", msg: tradeErrorMessage(e, side) });
    } finally {
      setTrading(false);
    }
    return false;
  }

  const buy = (opts) => run("buy", () => manualBuy(symbol, opts), "BUY executed — position opened");
  const sell = (shares) => run("sell", () => manualSell(symbol, shares),
    `SELL executed — ${shares ? "partial sell" : "position closed"}`);

  const summary = overview?.summary ?? {};
  const position = (overview?.manual?.positions ?? []).find((p) => p.symbol === symbol.toUpperCase()) ?? null;
  const price = currentPrice ?? position?.current_price ?? 0;
  const pnl = position && price ? (price - position.avg_buy_price) * position.shares : position?.unrealized_pnl ?? 0;
  const pnlPct = position?.avg_buy_price ? ((price - position.avg_buy_price) / position.avg_buy_price) * 100 : 0;

  return {
    loading, loaded: overview != null, error, reload: load, trading, result, buy, sell,
    summary, hasAgreement: summary.agreement_accepted ?? false, cash: summary.available_cash ?? 0,
    position, price, pnl, pnlPct,
  };
}
