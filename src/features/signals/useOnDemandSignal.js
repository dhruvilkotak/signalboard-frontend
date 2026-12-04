// features/signals/useOnDemandSignal.js — the AI signal for one symbol.
// Moved out of SignalTab.jsx with the same rules, so phones and desktop share
// them:
//   • Nothing happens until `active` (the user opened the signal).
//   • Then it asks the backend first (peek). Only an already-generated signal
//     ("free") loads by itself. "uses_one" and "unlimited" wait for confirm();
//     "blocked" shows the none-left card. If the peek fails we ask, to be safe.
//   • One check per symbol while mounted; closing mid-check re-checks next time.
//
// gate: null | "checking" | { status: "uses_one"|"unlimited"|"blocked", quota, code }
import { useEffect, useRef, useState } from "react";
import { forceRegenerateSignal, getOnDemandSignal, peekOnDemandSignal } from "../../lib/api";

export function useOnDemandSignal(symbol, { active = true } = {}) {
  const [signal, setSignal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [gate, setGate] = useState(null);
  const [forcing, setForcing] = useState(false);
  const [forceMsg, setForceMsg] = useState(null);
  const startedRef = useRef(false);
  const [checkNo, setCheckNo] = useState(0);   // bump to run the check again

  async function load() {
    setGate(null); setError(null); setLoading(true);
    try {
      setSignal(await getOnDemandSignal(symbol));
    } catch (e) {
      if (e.code === "PAYWALL" || e.code === "WEEKLY_LIMIT") {
        setGate({ status: "blocked", code: e.code, quota: e.detail?.ondemand || null });
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!active || startedRef.current) return;
    startedRef.current = true;
    let cancelled = false, done = false;
    setGate("checking");
    peekOnDemandSignal(symbol)
      .then((p) => {
        done = true;
        if (cancelled) return;
        if (p?.status === "free") load();
        else setGate(p);
      })
      .catch(() => {
        done = true;
        if (!cancelled) setGate({ status: "uses_one", quota: null });
      });
    return () => {
      cancelled = true;
      if (!done) { startedRef.current = false; setGate(null); }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, symbol, checkNo]);

  /** Start over with a fresh quota check (never generates by itself). */
  function recheck() {
    startedRef.current = false;
    setError(null);
    setCheckNo((n) => n + 1);
  }

  /** Admin: regenerate now, bypassing today's shared cache. */
  async function forceRegenerate() {
    setForcing(true); setForceMsg(null);
    try {
      const data = await forceRegenerateSignal(symbol);
      setSignal(data);
      setError(null);
      setForceMsg({ type: "ok", text: `✓ Force regenerated — ${data.signal} ${data.confidence}` });
    } catch (e) {
      setForceMsg({ type: "err", text: `✗ Failed: ${e.message}` });
    } finally {
      setForcing(false);
      setTimeout(() => setForceMsg(null), 5000);
    }
  }

  return { signal, loading, error, gate, confirm: load, recheck, forcing, forceMsg, forceRegenerate };
}
