// pages/stock/signal/SignalGate.jsx — before a signal runs: confirm the
// spend, or explain that none are left. Same rules and words as desktop.
import { useState } from "react";
import { Sparkles, Zap } from "lucide-react";
import { PAYWALL_EVENT } from "../../../lib/api";
import { resetLabel } from "../../../features/signals/signalInfo";
import { Button, Pill } from "../../../ui";

export function SignalConfirm({ symbol, quota, unlimited, onGo, onCancel }) {
  const [busy, setBusy] = useState(false);
  const weekly = quota?.period === "week";
  const left = quota?.left;
  const limit = quota?.limit ?? 5;
  const reset = weekly ? resetLabel(quota) : null;

  return (
    <div className="sb-sig-gate">
      <Sparkles size={32} className="sb-sig-gate__icon" aria-hidden />
      <h2 className="sb-sig-gate__title">Generate AI signal for {symbol}?</h2>

      {!unlimited && left != null && (
        <Pill tone="amber" icon={<Zap size={12} />}>
          {left} of {limit} {weekly ? "signals left this week" : "free signals left"}
        </Pill>
      )}

      <p className="sb-sig-gate__text">
        {unlimited
          ? "This runs a new AI analysis for this stock."
          : left == null
          ? "This uses 1 of your on-demand signals."
          : <>This uses <b>1</b>. You’ll have <b>{left - 1} of {limit}</b> left{reset ? ` until ${reset}` : ""}.</>}
      </p>
      {!unlimited && left === 1 && (
        <p className="sb-sig-gate__warn">This is your last {weekly ? "signal this week" : "free signal"}.</p>
      )}
      <p className="sb-sig-gate__note">Opening {symbol} again today is free. Signals reset at 11:59 PM ET.</p>

      <div className="sb-sig-gate__actions">
        <Button block size="lg" loading={busy} onClick={() => { setBusy(true); onGo(); }}>
          {busy ? "Generating…" : unlimited ? "Generate" : "Generate · uses 1"}
        </Button>
        <Button block variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

export function SignalNoneLeft({ symbol, gate }) {
  const weekly = gate.code === "WEEKLY_LIMIT" || gate.quota?.period === "week";
  const reset = resetLabel(gate.quota);
  const limit = gate.quota?.limit ?? 5;
  const showOptions = () => window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, {
    detail: { code: gate.code || "PAYWALL", feature: "ondemand", ondemand: gate.quota },
  }));

  return (
    <div className="sb-sig-gate">
      <Zap size={32} className="sb-sig-gate__icon" aria-hidden />
      <h2 className="sb-sig-gate__title">{weekly ? "No signals left this week" : "No free signals left"}</h2>
      <p className="sb-sig-gate__text">
        {weekly
          ? <>You’ve used all {limit} on-demand signals this week.{reset ? ` They reset ${reset}.` : ""}</>
          : <>You’ve used all {limit} free AI signals, so a new one for {symbol} can’t be generated.
              Signals you already opened stay free until they expire.</>}
      </p>
      {!weekly && (
        <div className="sb-sig-gate__actions">
          <Button block size="lg" onClick={showOptions}>See options</Button>
        </div>
      )}
    </div>
  );
}
