// src/components/SignalTab.jsx
// Loads only while the AI Signal tab is open (`active`), never in the background.
// Shared cache: signals_ondemand/{symbol} — one Claude call per ticker per day across ALL users;
// every on-demand signal resets at 11:59 PM ET.
// Quota: asks the backend first (peek). Unlimited users and free re-views load straight
// away; a signal that would use 1 of the user's quota needs a click; none left shows
// the upgrade / reset message instead of calling the API.

import { useState } from "react";
import { PAYWALL_EVENT } from "../lib/api";
import { cacheStatus, resetLabel } from "../features/signals/signalInfo";
import { useOnDemandSignal } from "../features/signals/useOnDemandSignal";
import PredictionChart from "./signal/PredictionChart";
import InsiderActivity from "./signal/InsiderActivity";
import SentimentBar from "./signal/SentimentBar";
import KeyFactors from "./signal/KeyFactors";
import BullBearCase from "./signal/BullBearCase";

const MONO = "'IBM Plex Mono', monospace";

const SIG_COLOR = {
  BUY:  { color: "#3fb950", bg: "#0d2a1a", border: "#1a6336" },
  HOLD: { color: "#e3b341", bg: "#1a1206", border: "#6b4f06" },
  SELL: { color: "#f85149", bg: "#2a0808", border: "#7a1a1a" },
};
const CONF_COLOR = { HIGH: "#3fb950", MEDIUM: "#e3b341", LOW: "#f85149" };
const RISK_COLOR = { LOW: "#3fb950", MEDIUM: "#e3b341", HIGH: "#f85149" };

function fmt(n, d = 2)  { return n == null ? "—" : `$${Number(n).toFixed(d)}`; }
function fmtPct(n)       { return n == null ? "—" : `${n >= 0 ? "+" : ""}${Number(n).toFixed(2)}%`; }

// ── Loading skeleton ──────────────────────────────────────────────────────────
function Skeleton({ symbol }) {
  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <div style={{
          width: 8, height: 8, borderRadius: "50%", background: "#e3b341",
          animation: "blink 1s ease-in-out infinite",
        }} />
        <span style={{ fontFamily: MONO, fontSize: 10, color: "#6e7681" }}>
          Generating AI signal for {symbol}…
        </span>
      </div>
      {[200, 130, 80, 80, 60].map((h, i) => (
        <div key={i} style={{
          height: h, background: "#161b22", borderRadius: 8,
          marginBottom: 12, animation: "shimmer 1.5s ease-in-out infinite",
          animationDelay: `${i * 0.1}s`,
        }} />
      ))}
      <div style={{ fontFamily: MONO, fontSize: 8, color: "#3a4258", marginTop: 8 }}>
        Fetching price · SEC insider data · StockTwits sentiment…
      </div>
    </div>
  );
}

// ── Quota gate cards ──────────────────────────────────────────────────────────
function GateCard({ children }) {
  return (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
                  padding: 20, background: "#0d1117" }}>
      <div style={{ maxWidth: 420, width: "100%", background: "#161b22", border: "1px solid #30363d",
                    borderRadius: 12, padding: "22px 24px", fontFamily: MONO, textAlign: "center" }}>
        {children}
      </div>
    </div>
  );
}

const BTN = {
  fontFamily: MONO, fontSize: 12, fontWeight: 700, padding: "10px 18px", borderRadius: 8,
  border: "1px solid #1a6336", background: "#0d2a1a", color: "#3fb950", cursor: "pointer",
};

function ConfirmSpend({ symbol, quota, unlimited = false, onGo, onCancel }) {
  const [busy, setBusy] = useState(false);
  const weekly = quota?.period === "week";
  const left   = quota?.left;
  const limit  = quota?.limit ?? 5;
  return (
    <GateCard>
      <div style={{ fontSize: 22, marginBottom: 6 }}>🤖</div>
      <div style={{ fontSize: 14, color: "#e6edf3", fontWeight: 700, marginBottom: 12 }}>
        Generate AI signal for {symbol}?
      </div>

      {!unlimited && left != null && (
        <div style={{ display: "inline-block", marginBottom: 12, padding: "6px 12px", borderRadius: 8,
                      background: "#1a1206", border: "1px solid #6b4f06", fontSize: 12, color: "#e3b341" }}>
          ⚡ {left} of {limit} {weekly ? "signals left this week" : "free signals left"}
        </div>
      )}

      <div style={{ fontSize: 11, color: "#8b949e", lineHeight: 1.6, marginBottom: 6 }}>
        {unlimited
          ? "This runs a new AI analysis for this stock."
          : left == null
          ? "This uses 1 of your on-demand signals."
          : <>This uses <b style={{ color: "#e3b341" }}>1</b>. You'll have{" "}
              <b style={{ color: "#e6edf3" }}>{left - 1} of {limit}</b> left
              {weekly && resetLabel(quota) ? <> until {resetLabel(quota)}</> : null}.</>}
      </div>
      {!unlimited && left === 1 && (
        <div style={{ fontSize: 10, color: "#f0883e", marginBottom: 6 }}>
          This is your last {weekly ? "signal this week" : "free signal"}.
        </div>
      )}
      <div style={{ fontSize: 10, color: "#6e7681", marginBottom: 16 }}>
        Opening {symbol} again today is free. Signals reset at 11:59 PM ET.
      </div>

      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        <button style={{ ...BTN, border: "1px solid #30363d", background: "transparent", color: "#8b949e" }}
                disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button style={{ ...BTN, opacity: busy ? 0.6 : 1 }} disabled={busy}
                onClick={() => { setBusy(true); onGo(); }}>
          {busy ? "Generating…" : unlimited ? "Generate" : "Generate · uses 1"}
        </button>
      </div>
    </GateCard>
  );
}

function NoneLeft({ symbol, gate }) {
  const weekly = gate.code === "WEEKLY_LIMIT" || gate.quota?.period === "week";
  const showOptions = () => window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, {
    detail: { code: gate.code || "PAYWALL", feature: "ondemand", ondemand: gate.quota },
  }));
  return (
    <GateCard>
      <div style={{ fontSize: 22, marginBottom: 6 }}>⚡</div>
      <div style={{ fontSize: 14, color: "#e6edf3", fontWeight: 700, marginBottom: 10 }}>
        {weekly ? "No signals left this week" : "No free signals left"}
      </div>
      <div style={{ fontSize: 11, color: "#8b949e", lineHeight: 1.6, marginBottom: 16 }}>
        {weekly
          ? <>You've used all {gate.quota?.limit ?? 5} on-demand signals this week.
              {resetLabel(gate.quota) && <> They reset {resetLabel(gate.quota)}.</>}</>
          : <>You've used all {gate.quota?.limit ?? 5} free AI signals, so a new one for {symbol} can't be generated.
              Signals you already opened stay free until they expire.</>}
      </div>
      {!weekly && <button style={BTN} onClick={showOptions}>See options</button>}
    </GateCard>
  );
}

// ── Main SignalTab ────────────────────────────────────────────────────────────
export default function SignalTab({ symbol, currentPrice, isAdmin = false, active = true, onCancel }) {
  const { signal, loading, error, gate, confirm: load, forcing, forceMsg, forceRegenerate: handleForceRegenerate }
    = useOnDemandSignal(symbol, { active });

  const colors = signal ? (SIG_COLOR[signal.signal] || SIG_COLOR.HOLD) : null;
  const cache  = signal ? cacheStatus(signal) : null;

  // ── Not opened yet ─────────────────────────────────────────────────────────
  if (!active && !signal && !loading && !gate) return null;

  // ── Quota gate ─────────────────────────────────────────────────────────────
  if (gate === "checking") return <Skeleton symbol={symbol} />;
  if (gate?.status === "uses_one" || gate?.status === "unlimited")
    return <ConfirmSpend symbol={symbol} quota={gate.quota} unlimited={gate.status === "unlimited"} onGo={load} onCancel={onCancel} />;
  if (gate?.status === "blocked")  return <NoneLeft symbol={symbol} gate={gate} />;

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) return <Skeleton symbol={symbol} />;

  // ── Error state ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div style={{ padding: 20 }}>
        <div style={{
          background: "#2a0808", border: "1px solid #7a1a1a",
          borderRadius: 10, padding: "16px 20px",
          fontFamily: MONO, fontSize: 11, color: "#f85149",
        }}>
          Failed to load signal: {error}
        </div>
      </div>
    );
  }

  if (!signal) return null;

  // ── Signal result ──────────────────────────────────────────────────────────
  return (
    <div style={{ height: "100%", overflowY: "auto", padding: 20, background: "#0d1117" }}>

      {/* ── Admin force regenerate bar ── */}
      {isAdmin && (
        <div style={{
          marginBottom: 10, padding: "7px 10px", borderRadius: 6,
          background: "#388bfd08", border: "1px solid #388bfd30",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <span style={{ fontFamily: MONO, fontSize: 9, color: "#58a6ff", fontWeight: 700 }}>⚙ ADMIN</span>
          <span style={{ fontFamily: MONO, fontSize: 9, color: "#6e7681", flex: 1 }}>
            Force regenerate bypasses today's cache — generates fresh signal now
          </span>
          {forceMsg && (
            <span style={{ fontFamily: MONO, fontSize: 9,
              color: forceMsg.type === "ok" ? "#3fb950" : "#f85149" }}>
              {forceMsg.text}
            </span>
          )}
          <button onClick={handleForceRegenerate} disabled={forcing || loading}
            style={{ padding: "4px 12px", borderRadius: 5, fontFamily: MONO, fontSize: 10,
              fontWeight: 700, border: "1px solid #388bfd50",
              background: forcing ? "#388bfd10" : "#388bfd18",
              color: forcing ? "#6e7681" : "#58a6ff",
              cursor: (forcing || loading) ? "not-allowed" : "pointer",
              opacity: (forcing || loading) ? 0.6 : 1 }}>
            {forcing ? "⟳ Regenerating…" : "⚡ Force Regenerate"}
          </button>
        </div>
      )}

      {/* ── Cache status bar ── */}
      <div style={{
        marginBottom: 12, borderRadius: 6, overflow: "hidden",
        border: `1px solid ${cache?.isStale ? "#e3b34140" : cache?.expired ? "#f8514940" : "#21262d"}`,
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "5px 10px",
          background: cache?.isStale ? "#e3b34108" : cache?.expired ? "#f8514908" : "#161b22",
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
            background: cache?.expired ? "#f85149" : cache?.isStale ? "#e3b341" : "#3fb950",
          }} />
          <span style={{ fontFamily: MONO, fontSize: 9, color: "#8b949e" }}>
            Generated {cache?.ageStr}
            {cache?.sessionLabel ? ` · ${cache.sessionLabel}` : ""}
            {" · shared across all users"}
          </span>
          <span style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 9,
            color: cache?.expired ? "#f85149" : cache?.isStale ? "#e3b341" : "#6e7681",
            flexShrink: 0,
          }}>
            {cache?.expired
              ? "expired — refreshing"
              : `valid for ${cache?.leftStr}`}
          </span>
        </div>
        {/* Staleness warning */}
        {cache?.isStale && !cache?.expired && (
          <div style={{
            padding: "4px 10px", background: "#e3b34110",
            fontFamily: MONO, fontSize: 9, color: "#e3b341",
            borderTop: "1px solid #e3b34120",
          }}>
            ⚠ Signal is {cache.ageStr} old — market may have moved. Click to refresh.
          </div>
        )}
      </div>

      {/* ── Signal header card ── */}
      <div style={{
        background: colors.bg, border: `1px solid ${colors.border}`,
        borderRadius: 12, padding: "16px 20px", marginBottom: 14,
        boxShadow: `0 0 24px ${colors.color}18`,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>

          {/* Signal + confidence + summary */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, marginRight: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontFamily: MONO, fontSize: 28, fontWeight: 700, color: colors.color, letterSpacing: 2 }}>
                {signal.signal}
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{
                  fontFamily: MONO, fontSize: 9, fontWeight: 700,
                  color: CONF_COLOR[signal.confidence],
                  background: `${CONF_COLOR[signal.confidence]}18`,
                  border: `1px solid ${CONF_COLOR[signal.confidence]}44`,
                  borderRadius: 4, padding: "2px 7px",
                }}>
                  {signal.confidence} CONFIDENCE
                </span>
                <span style={{ fontFamily: MONO, fontSize: 9, color: RISK_COLOR[signal.risk], paddingLeft: 2 }}>
                  {signal.risk} RISK
                </span>
              </div>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 11, color: "#8b949e", lineHeight: 1.6 }}>
              {signal.summary}
            </div>
          </div>

          {/* Price targets column */}
          <div style={{
            display: "flex", flexDirection: "column", gap: 6,
            background: "#0d1117", borderRadius: 8, padding: "10px 14px",
            border: "1px solid #21262d", minWidth: 160, flexShrink: 0,
          }}>
            {[
              ["Current",   currentPrice || signal.price_at_signal, null],
              ["Target",    signal.target_price,  signal.expected_return_pct],
              ["Stop Loss", signal.stop_loss,      null],
            ].map(([label, val, pct]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ fontFamily: MONO, fontSize: 8, color: "#6e7681" }}>{label.toUpperCase()}</span>
                <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, color: "#e6edf3" }}>{fmt(val)}</span>
                  {pct != null && (
                    <span style={{ fontFamily: MONO, fontSize: 9, color: pct >= 0 ? "#3fb950" : "#f85149" }}>
                      {fmtPct(pct)}
                    </span>
                  )}
                </div>
              </div>
            ))}
            <div style={{ borderTop: "1px solid #21262d", paddingTop: 6, marginTop: 2 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontFamily: MONO, fontSize: 8, color: "#6e7681" }}>TIMEFRAME</span>
                <span style={{ fontFamily: MONO, fontSize: 9, color: "#58a6ff" }}>{signal.timeframe}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Price prediction chart ── */}
      <PredictionChart
        current={currentPrice || signal.price_at_signal}
        targets={signal.price_targets}
        signal={signal.signal}
      />

      {/* ── Key factors ── */}
      <KeyFactors factors={signal.key_factors} />

      {/* ── Bull / Bear case ── */}
      <BullBearCase bullCase={signal.bull_case} bearCase={signal.bear_case} />

      {/* ── Retail sentiment ── */}
      <SentimentBar sentiment={signal.sentiment} />

      {/* ── Insider activity ── */}
      <InsiderActivity trades={signal.insider_trades} summary={signal.insider_summary} />

      {/* ── Disclaimer ── */}
      <div style={{
        fontFamily: MONO, fontSize: 8, color: "#3a4258", lineHeight: 1.6,
        borderTop: "1px solid #21262d", paddingTop: 10, marginTop: 4,
      }}>
        ⚠ AI-generated signal for informational purposes only. Not financial advice.
        Signal is shared across all users. Refreshes each market session (pre-market/market/post-market).
      </div>
    </div>
  );
}