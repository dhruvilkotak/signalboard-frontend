// pages/stock/signal/SignalResult.jsx — the signal itself: verdict,
// confidence, risk, summary, targets, freshness, prediction chart, details.
import PredictionChart from "../../../components/signal/PredictionChart";
import { cacheStatus } from "../../../features/signals/signalInfo";
import { money, signedPct } from "../../../lib/format";
import { Button, Pill, cx } from "../../../ui";
import { BullBear, Insiders, KeyFactors, Sentiment } from "./SignalDetails";

const VERDICT_TONE = { BUY: "up", HOLD: "amber", SELL: "down" };
const LEVEL_TONE = { HIGH: "up", MEDIUM: "amber", LOW: "down" };
const RISK_TONE = { LOW: "up", MEDIUM: "amber", HIGH: "down" };

function Freshness({ signal }) {
  const c = cacheStatus(signal);
  if (!c) return null;
  const state = c.expired ? "expired" : c.isStale ? "stale" : "fresh";
  return (
    <div className={cx("sb-sig__fresh", `is-${state}`)} role="status">
      <span className="sb-sig__dot" aria-hidden />
      <span>
        Generated {c.ageStr}{c.sessionLabel ? ` · ${c.sessionLabel}` : ""} ·{" "}
        {c.expired ? "expired, refreshing" : `valid for ${c.leftStr}`}
        {state === "stale" && <><br />Over 2 hours old in market hours. Prices may have moved.</>}
      </span>
    </div>
  );
}

function AdminBar({ forcing, forceMsg, onForce }) {
  return (
    <div className="sb-sig__admin">
      <div>
        <Pill tone="blue">Admin</Pill>
        <p className="sb-sig__small sb-sig__muted">Force regenerate skips today’s shared cache and runs a new analysis now.</p>
        {forceMsg && <p className={`sb-sig__small ${forceMsg.type === "ok" ? "sb-up" : "sb-down"}`}>{forceMsg.text}</p>}
      </div>
      <Button size="sm" variant="secondary" loading={forcing} onClick={onForce}>
        {forcing ? "Regenerating…" : "Force regenerate"}
      </Button>
    </div>
  );
}

export default function SignalResult({ signal, currentPrice, isAdmin, forcing, forceMsg, onForce }) {
  const tone = VERDICT_TONE[signal.signal] || "amber";
  const now = currentPrice || signal.price_at_signal;
  return (
    <div className="sb-sig">
      {isAdmin && <AdminBar forcing={forcing} forceMsg={forceMsg} onForce={onForce} />}
      <Freshness signal={signal} />

      <section className={`sb-sig__hero sb-sig__hero--${tone}`} aria-label="Signal">
        <p className={`sb-sig__verdict sb-${tone}`}>{signal.signal}</p>
        <div className="sb-sig__pills">
          <Pill tone={LEVEL_TONE[signal.confidence] || "neutral"}>{signal.confidence} confidence</Pill>
          {signal.conviction && <Pill tone={LEVEL_TONE[signal.conviction] || "neutral"}>{signal.conviction} conviction</Pill>}
          <Pill tone={RISK_TONE[signal.risk] || "neutral"}>{signal.risk} risk</Pill>
        </div>
        {signal.summary && <p className="sb-sig__summary">{signal.summary}</p>}
      </section>

      <dl className="sb-sig__targets">
        <div><dt>Now</dt><dd>{money(now)}</dd></div>
        <div>
          <dt>Target</dt>
          <dd>{money(signal.target_price)}
            {signal.expected_return_pct != null && (
              <span className={signal.expected_return_pct >= 0 ? "sb-up" : "sb-down"}> {signedPct(signal.expected_return_pct)}</span>
            )}
          </dd>
        </div>
        <div><dt>Stop loss</dt><dd>{money(signal.stop_loss)}</dd></div>
        <div><dt>Timeframe</dt><dd>{signal.timeframe || "—"}</dd></div>
      </dl>

      <div className="sb-sig__chart">
        <PredictionChart current={now} targets={signal.price_targets} signal={signal.signal} />
      </div>

      <KeyFactors factors={signal.key_factors} />
      <BullBear bull={signal.bull_case} bear={signal.bear_case} />
      <Sentiment sentiment={signal.sentiment} />
      <Insiders trades={signal.insider_trades} summary={signal.insider_summary} />

      <p className="sb-sig__disclaimer">
        AI-generated signal for information only. Not financial advice. Shared across all users and
        refreshed each market session.
      </p>
    </div>
  );
}
