// features/autotrade/useStrategyActions.js — start / add / reduce / pause /
// resume / stop a strategy and accept the agreement. Reloads the portfolio
// after each one and reports success or failure as a short message.
import { useState } from "react";
import {
  portfolioAcceptAgreement, portfolioAllocate, portfolioPause, portfolioReduce, portfolioStop,
} from "../../lib/api";
import { money } from "../../lib/format";

export function useStrategyActions(reload) {
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const flash = (msg, tone = "ok") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3500);
  };

  /** Runs one action; resolves to the server's reply, or null on failure. */
  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      const res = await fn();
      await reload?.();
      if (okMsg) flash(typeof okMsg === "function" ? okMsg(res) : okMsg);
      return res ?? {};
    } catch (e) {
      flash(e?.message || "That didn’t work. Try again.", "err");
      return null;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy, toast,
    accept: () => run(portfolioAcceptAgreement, "Agreement accepted"),
    add: (sk, label, amount) => run(() => portfolioAllocate(sk, amount), `${money(amount)} added to ${label}`),
    reduce: (sk, label, amount) => run(() => portfolioReduce(sk, amount), `${money(amount)} moved back to your cash`),
    pause: (sk, label, paused) => run(() => portfolioPause(sk, paused), `${label} ${paused ? "paused" : "resumed"}`),
    stop: (sk) => run(() => portfolioStop(sk)),           // the "stopped" sheet reports the result
  };
}
