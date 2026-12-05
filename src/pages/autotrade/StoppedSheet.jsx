// pages/autotrade/StoppedSheet.jsx — after Stop: what came back to your cash,
// then put it in another strategy or keep it as cash.
import { CheckCircle2 } from "lucide-react";
import { strategyStatus } from "../../features/autotrade/strategy";
import { money } from "../../lib/format";
import { Button, RowButton, Sheet } from "../../ui";

export default function StoppedSheet({ result, strategies, onPick, onClose }) {
  if (!result) return null;
  const others = Object.entries(strategies ?? {}).filter(([sk]) => sk !== result.sk);
  return (
    <Sheet open title={`${result.label} stopped`} onClose={onClose}
           footer={<Button block variant="secondary" onClick={onClose}>Keep as cash</Button>}>
      <p className="sb-at__done">
        <CheckCircle2 size={20} className="sb-up" aria-hidden />
        <span>
          {result.returned != null ? `${money(result.returned)} moved to your cash.` : "Everything moved to your cash."}
          {result.cash != null && <> Cash now <b>{money(result.cash)}</b>.</>}
        </span>
      </p>
      {others.length > 0 && <p className="sb-pt__small sb-pt__muted">Put it in another strategy:</p>}
      <div className="sb-at__picks">
        {others.map(([sk, d]) => (
          <RowButton key={sk} label={d.config?.label}
                     hint={strategyStatus(d) === "off" ? d.config?.risk_level && `${d.config.risk_level[0]}${d.config.risk_level.slice(1).toLowerCase()} risk` : "Add more"}
                     onClick={() => onPick(sk)} />
        ))}
      </div>
    </Sheet>
  );
}
