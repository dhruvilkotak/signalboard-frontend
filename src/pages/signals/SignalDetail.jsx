// pages/signals/SignalDetail.jsx — one signal full screen on phones: the call,
// price then / target / stop-loss, projection, summary, the analysis, history,
// a button to open the stock, and (admins) delete.
import { useState } from "react";
import PredictionChart from "../../components/signal/PredictionChart";
import { levelLabel, madeType, sessionLabel, timeAgo } from "../../features/signals/feed";
import { deleteSignalSnapshot } from "../../lib/api";
import { money, signedPct } from "../../lib/format";
import FullScreen from "../../shell/FullScreen";
import { Button, Pill } from "../../ui";
import { BullBear, Insiders, KeyFactors, Sentiment } from "../stock/signal/SignalDetails";
import SignalHistory from "./SignalHistory";
import { CALL_TONE, ChangedTag } from "./SignalRow";
import "../stock/signal/signal.css";
import "./signals.css";

const HERO_TONE = { BUY: "up", SELL: "down", HOLD: "amber" };

function DeleteSignal({ sig, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const remove = async () => {
    if (!sig.snapshot_doc_id) { setErr("This signal has no snapshot id."); return; }
    if (!window.confirm(`Delete the ${sig.symbol} signal?`)) return;
    setBusy(true); setErr(null);
    try { await deleteSignalSnapshot(sig.snapshot_doc_id); onDeleted(sig); }
    catch (e) { setErr(e?.message || "Couldn’t delete"); setBusy(false); }
  };
  return (
    <div className="sb-sig__admin">
      <div>
        <Pill tone="blue">Admin</Pill>
        {err && <p className="sb-sig__small sb-down">{err}</p>}
      </div>
      <Button size="sm" variant="secondary" loading={busy} onClick={remove}>Delete signal</Button>
    </div>
  );
}

export default function SignalDetail({ sig, isAdmin, onClose, onOpenStock, onDeleted }) {
  const type = madeType(sig);
  const ret = sig.expected_return_pct;
  const when = [timeAgo(sig.generated_at), sessionLabel(sig.session)].filter(Boolean).join(" · ");

  return (
    <FullScreen title={sig.symbol} back flush onClose={onClose} closeLabel="Back to signals">
      <div className="sb-sig sb-sg__detail">
        <section className={`sb-sig__hero sb-sig__hero--${HERO_TONE[type] || "amber"}`} aria-label="Signal">
          <p className={`sb-sig__verdict sb-${HERO_TONE[type] || "amber"}`}>{type}</p>
          <div className="sb-sig__pills">
            {sig.confidence && <Pill tone={CALL_TONE[type]}>{levelLabel(sig.confidence)} confidence</Pill>}
            {sig.conviction_score != null && <Pill>conviction {sig.conviction_score}/10</Pill>}
            <ChangedTag sig={sig} />
          </div>
          {when && <p className="sb-sig__small sb-sig__muted">{when}</p>}
          {sig.summary && <p className="sb-sig__summary">{sig.summary}</p>}
        </section>

        <dl className="sb-sig__targets">
          <div><dt>Price then</dt><dd>{money(sig.price_at_signal)}</dd></div>
          <div>
            <dt>Target</dt>
            <dd>{money(sig.target_price)}
              {ret != null && <span className={ret >= 0 ? "sb-up" : "sb-down"}> {signedPct(ret)}</span>}
            </dd>
          </div>
          <div><dt>Stop loss</dt><dd>{money(sig.stop_loss)}</dd></div>
          {sig.timeframe && <div><dt>Timeframe</dt><dd>{sig.timeframe}</dd></div>}
        </dl>

        {sig.price_targets && (
          <div className="sb-sig__chart">
            <PredictionChart current={sig.price_at_signal} targets={sig.price_targets} signal={type} />
          </div>
        )}

        <KeyFactors factors={sig.key_factors} />
        <BullBear bull={sig.bull_case} bear={sig.bear_case} />
        <Sentiment sentiment={sig.sentiment} />
        <Insiders trades={sig.insider_trades} summary={sig.insider_summary} />
        <SignalHistory sig={sig} />

        <Button block onClick={() => onOpenStock(sig.symbol)}>Open {sig.symbol}</Button>
        {isAdmin && <><div className="sb-sig__gap" /><DeleteSignal sig={sig} onDeleted={onDeleted} /></>}

        <p className="sb-sig__disclaimer">AI-generated signal for information only. Not financial advice.</p>
      </div>
    </FullScreen>
  );
}
