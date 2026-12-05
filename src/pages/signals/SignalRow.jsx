// pages/signals/SignalRow.jsx — one stock in the phone signal list:
// symbol + confidence · conviction · age, and the call with expected return.
import { signedPct } from "../../lib/format";
import { Pill } from "../../ui";
import { currentType, levelLabel, madeType, timeAgo } from "../../features/signals/feed";

export const CALL_TONE = { BUY: "up", SELL: "down", HOLD: "neutral" };

/** Amber "now HOLD" tag when the latest call differs from this signal. */
export function ChangedTag({ sig }) {
  if (!sig.signal_changed) return null;
  return <Pill tone="amber">now {currentType(sig) || "?"}</Pill>;
}

export default function SignalRow({ sig, onOpen }) {
  const type = madeType(sig);
  const ret = sig.expected_return_pct;
  const meta = [
    levelLabel(sig.confidence),
    sig.conviction_score != null ? `${sig.conviction_score}/10` : null,
    timeAgo(sig.generated_at),
  ].filter(Boolean).join(" · ");

  return (
    <li>
      <button type="button" className="sb-pt__trade" onClick={() => onOpen(sig)}
              aria-label={`${sig.symbol}, ${type}${ret != null ? `, expected ${signedPct(ret)}` : ""}`}>
        <span className="sb-pt__tid">
          <span className="sb-sg__sym">
            <span className="sb-pt__tsym">{sig.symbol}</span>
            <ChangedTag sig={sig} />
          </span>
          <span className="sb-pt__small sb-pt__muted">{meta}</span>
        </span>
        <span className="sb-pt__tnum">
          <Pill tone={CALL_TONE[type]}>{type}</Pill>
          {ret != null && <span className={ret >= 0 ? "sb-up" : "sb-down"}>{signedPct(ret)}</span>}
        </span>
      </button>
    </li>
  );
}
