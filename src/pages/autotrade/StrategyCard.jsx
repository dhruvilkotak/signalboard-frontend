// pages/autotrade/StrategyCard.jsx — one strategy in the Auto-trade list.
// Running/paused: value in it, stocks held, P&L. Not started: what it does
// and a Start button.
import { STATUS, RISK_LABEL, RISK_TONE, strategyStatus } from "../../features/autotrade/strategy";
import { money, signedMoney } from "../../lib/format";
import { Button, Pill } from "../../ui";

export function StatusPill({ data }) {
  const st = STATUS[strategyStatus(data)];
  return <Pill tone={st.tone}>{st.label}</Pill>;
}

export default function StrategyCard({ data, onOpen, onStart }) {
  const cfg = data.config ?? {};
  const a = data.allocation;
  const held = data.positions?.length ?? 0;

  return (
    <li className="sb-at__card">
      <button type="button" className="sb-at__cardbtn" onClick={onOpen} aria-label={`Open ${cfg.label}`}>
        <span className="sb-pt__row">
          <span className="sb-at__name">{cfg.label}</span>
          {a ? <StatusPill data={data} /> : <Pill tone={RISK_TONE[cfg.risk_level]}>{RISK_LABEL[cfg.risk_level] || cfg.risk_level}</Pill>}
        </span>
        {a ? (
          <span className="sb-pt__row sb-at__meta">
            <span className="sb-pt__muted">{money(a.total_value)} · {held} {held === 1 ? "stock" : "stocks"}</span>
            <span className={(a.pnl ?? 0) >= 0 ? "sb-up" : "sb-down"}>{signedMoney(a.pnl ?? 0)}</span>
          </span>
        ) : (
          <span className="sb-pt__small sb-pt__muted sb-at__desc">{cfg.description}</span>
        )}
      </button>
      {!a && <Button block size="sm" onClick={onStart}>Start with funds</Button>}
    </li>
  );
}
