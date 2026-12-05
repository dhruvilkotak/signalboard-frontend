// pages/autotrade/ConfirmSheet.jsx — confirm Pause / Resume / Stop.
import { money } from "../../lib/format";
import { Button, Sheet } from "../../ui";
import { Line } from "../stock/trade/TradeSheets";

export default function ConfirmSheet({ kind, data, cash, busy, onConfirm, onClose }) {
  if (!kind || !data) return null;
  const cfg = data.config ?? {};
  const a = data.allocation ?? {};
  const held = data.positions?.length ?? 0;
  const paused = !!a.is_paused;

  if (kind === "stop") {
    const back = a.total_value ?? 0;
    return (
      <Sheet open title={`Stop ${cfg.label}?`} onClose={onClose}
        footer={<>
          <Button block size="lg" variant="danger" loading={busy} onClick={onConfirm}>Stop and sell all</Button>
          <Button block variant="ghost" onClick={onClose}>Cancel</Button>
        </>}>
        <p className="sb-at__lead">
          {held ? `Sells all ${held} ${held === 1 ? "stock" : "stocks"} now at market price` : "Ends the strategy"} and moves everything back to your cash.
        </p>
        <dl className="sb-trade__facts">
          <Line label="Stocks to sell">{held}</Line>
          <Line label="Moves to cash">≈ {money(back)}</Line>
          <Line label="Cash after">≈ {money(cash + back)}</Line>
        </dl>
        <p className="sb-trade__err">This can’t be undone.</p>
      </Sheet>
    );
  }

  return (
    <Sheet open title={`${paused ? "Resume" : "Pause"} ${cfg.label}?`} onClose={onClose}
      footer={<Button block size="lg" variant={paused ? "primary" : "secondary"} loading={busy} onClick={onConfirm}>
        {paused ? "Resume" : "Pause"}
      </Button>}>
      <p className="sb-at__lead">
        {paused
          ? "The bot starts buying again on the next qualifying signal."
          : "No new buys. Stocks you hold stay, and their stop-losses keep working."}
      </p>
      <dl className="sb-trade__facts">
        <Line label="Stocks held">{held}</Line>
        <Line label="Invested">{money(a.invested ?? 0)}</Line>
        <Line label="Idle cash">{money(a.cash_in_strategy ?? 0)}</Line>
      </dl>
    </Sheet>
  );
}
