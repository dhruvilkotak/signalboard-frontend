// pages/stock/signal/SignalScreen.jsx — AI Signal on phones. Same logic as
// desktop (useOnDemandSignal): checks your quota first and only runs a new
// analysis after you tap Generate.
import { useOnDemandSignal } from "../../../features/signals/useOnDemandSignal";
import { Button, Skeleton } from "../../../ui";
import { SignalConfirm, SignalNoneLeft } from "./SignalGate";
import SignalResult from "./SignalResult";
import "./signal.css";

function Loading({ symbol, checking }) {
  return (
    <div className="sb-sig" aria-busy="true">
      <p className="sb-sig__loading" role="status">
        <span className="sb-sig__dot sb-sig__dot--pulse" aria-hidden />
        {checking ? `Checking ${symbol}…` : `Generating AI signal for ${symbol}…`}
      </p>
      <Skeleton height={150} radius={16} />
      <div className="sb-sig__gap" />
      <Skeleton height={90} radius={12} />
      <div className="sb-sig__gap" />
      <Skeleton height={120} radius={12} />
      {!checking && <p className="sb-sig__small sb-sig__muted">Fetching price · SEC insider data · StockTwits sentiment…</p>}
    </div>
  );
}

export default function SignalScreen({ symbol, currentPrice, isAdmin, onCancel }) {
  const s = useOnDemandSignal(symbol, { active: true });

  if (s.gate === "checking") return <Loading symbol={symbol} checking />;
  if (s.gate?.status === "uses_one" || s.gate?.status === "unlimited") {
    return <SignalConfirm symbol={symbol} quota={s.gate.quota} unlimited={s.gate.status === "unlimited"}
                          onGo={s.confirm} onCancel={onCancel} />;
  }
  if (s.gate?.status === "blocked") return <SignalNoneLeft symbol={symbol} gate={s.gate} />;
  if (s.loading) return <Loading symbol={symbol} />;
  if (s.error) {
    return (
      <div className="sb-sig-gate">
        <h2 className="sb-sig-gate__title">Couldn’t load the signal</h2>
        <p className="sb-sig-gate__text">{s.error}</p>
        <div className="sb-sig-gate__actions">
          <Button block variant="secondary" onClick={s.recheck}>Try again</Button>
        </div>
      </div>
    );
  }
  if (!s.signal) return null;
  return (
    <SignalResult signal={s.signal} currentPrice={currentPrice} isAdmin={isAdmin}
                  forcing={s.forcing} forceMsg={s.forceMsg} onForce={s.forceRegenerate} />
  );
}
