// pages/signals/SignalHistory.jsx — past signals for one stock (replaces
// the desktop 📋 popup on phones).
import { useSignalHistory } from "../../features/signals/useSignalHistory";
import { levelLabel, madeType } from "../../features/signals/feed";
import { money } from "../../lib/format";
import { Pill, Skeleton } from "../../ui";
import { CALL_TONE } from "./SignalRow";

const day = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—");

export default function SignalHistory({ sig }) {
  const { history, loading, error } = useSignalHistory(sig.symbol);
  return (
    <section className="sb-sig__sec" aria-labelledby="sb-sg-hist">
      <h3 id="sb-sg-hist" className="sb-sig__h">History <span className="sb-sig__muted">· last 20 days</span></h3>
      {loading ? (
        <Skeleton height={96} radius={12} />
      ) : error ? (
        <p className="sb-sig__small sb-down">Couldn’t load history.</p>
      ) : history.length === 0 ? (
        <p className="sb-sig__small sb-sig__muted">No history yet. It builds as new signals are made.</p>
      ) : (
        <ul className="sb-sg__hist">
          {history.map((h, i) => {
            const isNow = h.snapshot_id ? h.snapshot_id === sig.snapshot_id : h.generated_at === sig.generated_at;
            const type = madeType(h);
            return (
              <li key={h.snapshot_id || `${h.generated_at}-${i}`} className={isNow ? "is-now" : undefined}>
                <span className="sb-sg__hdate">{day(h.generated_at)}{isNow && <span className="sb-sig__muted"> · now</span>}</span>
                <Pill tone={CALL_TONE[type]}>{type}</Pill>
                <span className="sb-sig__muted">{levelLabel(h.confidence) || "—"}</span>
                <span className="sb-sig__muted">{h.conviction_score != null ? `${h.conviction_score}/10` : "—"}</span>
                <span className="sb-sg__hprice">{money(h.price_at_signal)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
