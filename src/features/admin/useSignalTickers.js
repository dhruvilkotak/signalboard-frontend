// features/admin/useSignalTickers.js — the stocks the scheduled signal scan
// covers (config/signal_tickers), max 50. New symbols are checked for a price.
import { useCallback, useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { useAuthContext } from "../../App";
import { db } from "../../lib/firebase";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";
export const TICKER_LIMIT = 50;
export const DEFAULT_TICKERS = ["SPY", "VOO", "JEPI", "JEPQ", "SCHD", "SGOV", "MSFT", "AAPL", "NVDA", "GOOGL", "AMZN", "META", "HOOD"];

export function useSignalTickers() {
  const { user } = useAuthContext();
  const [tickers, setTickers] = useState([]);
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    getDoc(doc(db, "config", "signal_tickers"))
      .then((snap) => setTickers(snap.exists() ? snap.data().symbols || DEFAULT_TICKERS : DEFAULT_TICKERS))
      .catch(() => setTickers(DEFAULT_TICKERS));
  }, []);

  const save = useCallback(async (list) => {
    await setDoc(doc(db, "config", "signal_tickers"), { symbols: list, updated_at: serverTimestamp(), updated_by: user.uid });
    setTickers(list);
  }, [user]);

  /** Resolves true when added (so the input can clear). */
  const add = async (raw) => {
    const sym = (raw || "").trim().toUpperCase();
    if (!sym) return false;
    if (tickers.includes(sym)) { setMsg({ type: "error", text: `${sym} is already in the list.` }); return false; }
    if (tickers.length >= TICKER_LIMIT) { setMsg({ type: "error", text: `Maximum ${TICKER_LIMIT} tickers allowed.` }); return false; }
    setAdding(true);
    setMsg(null);
    try {
      const res = await fetch(`${API}/api/quote/${sym}`);
      if (!res.ok) throw new Error("Symbol not found");
      const data = await res.json();
      if (!data.price) throw new Error("No price data — invalid symbol");
      await save([...tickers, sym]);
      setMsg({ type: "success", text: `${sym} added at $${data.price}` });
      return true;
    } catch (err) {
      setMsg({ type: "error", text: `${sym}: ${err.message}` });
      return false;
    } finally {
      setAdding(false);
    }
  };

  const remove = async (sym) => {
    if (!window.confirm(`Remove ${sym} from signal tickers?`)) return;
    await save(tickers.filter((t) => t !== sym));
    setMsg({ type: "success", text: `${sym} removed.` });
  };

  return { tickers, adding, msg, setMsg, add, remove };
}
