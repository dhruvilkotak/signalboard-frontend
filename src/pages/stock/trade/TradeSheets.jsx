// pages/stock/trade/TradeSheets.jsx — Buy and Sell as bottom sheets.
// Same rules as desktop (features/portfolio/trade): buy by $ or shares,
// can't exceed cash; sell all or part, can't exceed what you hold.
import { useState } from "react";
import { buyEstimate, quickAmounts, sellEstimate } from "../../../features/portfolio/trade";
import { money, signedMoney } from "../../../lib/format";
import { Button, Sheet, cx } from "../../../ui";

function Segmented({ options, value, onChange, label }) {
  return (
    <div className="sb-trade__seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v}
                className={cx(value === v && "is-on")} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function AmountInput({ prefix, value, onChange, placeholder, label }) {
  return (
    <label className="sb-trade__amount">
      <span aria-hidden>{prefix}</span>
      <input type="number" inputMode="decimal" min="0" step="any" aria-label={label}
             placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export const Line = ({ label, children, tone }) => (
  <div className="sb-trade__line"><dt>{label}</dt><dd className={tone}>{children}</dd></div>
);

export function BuySheet({ open, symbol, price, cash, busy, onConfirm, onClose }) {
  const [mode, setMode] = useState("usd");
  const [value, setValue] = useState("");
  const est = buyEstimate({ mode, value, price, cash });
  const switchMode = (m) => { setMode(m); setValue(""); };

  return (
    <Sheet open={open} title={`Buy ${symbol}`} onClose={onClose}
      footer={
        <Button block size="lg" disabled={!est.valid} loading={busy}
                onClick={() => onConfirm(mode === "usd" ? { amountUsd: est.amount } : { shares: est.amount })}>
          {busy ? "Buying…" : "Confirm buy"}
        </Button>
      }>
      <dl className="sb-trade__facts">
        <Line label="Price">{money(price)}</Line>
        <Line label="Buying power">{money(cash)}</Line>
      </dl>
      <Segmented label="Buy in" value={mode} onChange={switchMode} options={[["usd", "Dollars"], ["shares", "Shares"]]} />
      {mode === "usd" && quickAmounts(cash).length > 0 && (
        <div className="sb-trade__quick">
          {quickAmounts(cash).map((v) => (
            <button key={v} type="button" className={cx("sb-chip", value === String(v) && "is-on")}
                    onClick={() => setValue(String(v))}>${v}</button>
          ))}
        </div>
      )}
      <AmountInput prefix={mode === "usd" ? "$" : "×"} value={value} onChange={setValue}
                   label={mode === "usd" ? "Amount in dollars" : "Number of shares"}
                   placeholder={mode === "usd" ? "150.00" : "0.25"} />
      {est.amount > 0 && (
        <dl className="sb-trade__facts sb-trade__facts--est">
          <Line label="Shares">{est.shares != null ? est.shares.toFixed(6) : "—"}</Line>
          <Line label="Total cost" tone={est.overBudget ? "sb-down" : ""}>{money(est.cost)}</Line>
        </dl>
      )}
      {est.overBudget && <p className="sb-trade__err" role="alert">That’s {money(est.over)} more than your buying power.</p>}
      <p className="sb-trade__note">Paper trade with virtual money. Fractional shares are fine. Auto-trade won’t manage this position.</p>
    </Sheet>
  );
}

export function SellSheet({ open, symbol, price, position, busy, onConfirm, onClose }) {
  const [mode, setMode] = useState("all");
  const [value, setValue] = useState("");
  const held = position?.shares ?? 0;
  const est = sellEstimate({ mode, value, held, avgBuy: position?.avg_buy_price, price });
  const switchMode = (m) => { setMode(m); setValue(""); };

  return (
    <Sheet open={open} title={`Sell ${symbol}`} onClose={onClose}
      footer={
        <Button block size="lg" variant="danger" disabled={!est.valid} loading={busy}
                onClick={() => onConfirm(mode === "partial" ? parseFloat(value) : null)}>
          {busy ? "Selling…" : mode === "all" ? "Confirm sell all" : "Confirm sell"}
        </Button>
      }>
      <dl className="sb-trade__facts">
        <Line label="Price">{money(price)}</Line>
        <Line label="You own">{held.toFixed(4)} shares</Line>
      </dl>
      <Segmented label="Sell" value={mode} onChange={switchMode} options={[["all", "Sell all"], ["partial", "Some shares"]]} />
      {mode === "partial" && (
        <AmountInput prefix="×" value={value} onChange={setValue} label="Shares to sell"
                     placeholder={`Up to ${held.toFixed(4)}`} />
      )}
      {est.tooMany && <p className="sb-trade__err" role="alert">You only own {held.toFixed(4)} shares.</p>}
      <dl className="sb-trade__facts sb-trade__facts--est">
        <Line label="Shares to sell">{est.shares.toFixed(4)}</Line>
        <Line label="You’ll get">{money(est.proceeds)}</Line>
        <Line label="Est. profit" tone={est.pnl >= 0 ? "sb-up" : "sb-down"}>{signedMoney(est.pnl)}</Line>
      </dl>
      <p className="sb-trade__note">Proceeds go back to your buying power.</p>
    </Sheet>
  );
}
