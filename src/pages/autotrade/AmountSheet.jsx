// pages/autotrade/AmountSheet.jsx — Add funds (or start) and Reduce.
// Add: from your cash, quick amounts + Max. Reduce: only idle cash in the
// strategy can come back (invested money stays in its stocks).
import { useState } from "react";
import { addAmounts, amountCheck, strategyRules } from "../../features/autotrade/strategy";
import { money } from "../../lib/format";
import { Button, Sheet, cx } from "../../ui";
import { AmountInput, Line } from "../stock/trade/TradeSheets";

export default function AmountSheet({ kind, data, cash, busy, onConfirm, onClose }) {
  const [value, setValue] = useState("");
  if (!kind || !data) return null;
  const cfg = data.config ?? {};
  const a = data.allocation;
  const isAdd = kind === "add";
  const max = isAdd ? cash : a?.cash_in_strategy ?? 0;
  const chk = amountCheck(value, max);
  const quick = isAdd ? addAmounts(max) : [];
  const title = isAdd ? (a ? `Add to ${cfg.label}` : `Start ${cfg.label}`) : `Reduce ${cfg.label}`;
  const verb = isAdd ? (a ? "Add" : "Start with") : "Move back";

  return (
    <Sheet open title={title} onClose={onClose}
      footer={
        <Button block size="lg" variant={isAdd ? "primary" : "secondary"} disabled={!chk.valid} loading={busy}
                onClick={() => onConfirm(chk.amount)}>
          {chk.amount > 0 ? `${verb} ${money(chk.amount)}` : verb}
        </Button>
      }>
      <dl className="sb-trade__facts">
        {isAdd ? <Line label="Cash to invest">{money(cash)}</Line> : (
          <>
            <Line label="Idle cash in strategy">{money(max)}</Line>
            <Line label="Invested in stocks">{money(a?.invested ?? 0)}</Line>
          </>
        )}
        {a && <Line label="In this strategy now">{money(a.total_value ?? a.allocated)}</Line>}
      </dl>
      {(quick.length > 0 || max > 0) && (
        <div className="sb-trade__quick">
          {quick.map((v) => (
            <button key={v} type="button" className={cx("sb-chip", value === String(v) && "is-on")}
                    onClick={() => setValue(String(v))}>{v >= 1000 ? `$${v / 1000}k` : `$${v}`}</button>
          ))}
          {max > 0 && (
            <button type="button" className={cx("sb-chip", value === String(+max.toFixed(2)) && "is-on")}
                    onClick={() => setValue(String(+max.toFixed(2)))}>Max</button>
          )}
        </div>
      )}
      <AmountInput prefix="$" value={value} onChange={setValue} placeholder={isAdd ? "500" : "100"}
                   label={isAdd ? "Amount to add" : "Amount to move back"} />
      {chk.over > 0 && (
        <p className="sb-trade__err" role="alert">
          {isAdd ? `That’s ${money(chk.over)} more than your cash.` : `Only ${money(max)} is idle; the rest is in stocks.`}
        </p>
      )}
      {chk.amount > 0 && !chk.over && (
        <dl className="sb-trade__facts sb-trade__facts--est">
          <Line label="Cash after">{money(isAdd ? cash - chk.amount : cash + chk.amount)}</Line>
        </dl>
      )}
      {isAdd && (
        <dl className="sb-trade__facts sb-at__rulesbox">
          {strategyRules(cfg).map(([l, v]) => <Line key={l} label={l}>{v}</Line>)}
        </dl>
      )}
      {isAdd && cfg.universe?.length > 0 && (
        <p className="sb-pt__small sb-pt__muted">Trades: {cfg.universe.join(" · ")}</p>
      )}
      <p className="sb-trade__note">
        {isAdd ? "Paper money. The bot buys and sells inside this strategy on its own."
               : "Idle cash goes back to your cash right away. To get everything back, use Stop."}
      </p>
    </Sheet>
  );
}
