// pages/stock/trade/PositionScreen.jsx — your position in one stock and
// Buy / Sell on phones. Same rules as desktop: needs the paper-trading
// agreement, trading only while the market allows it, can't overspend.
import { useState } from "react";
import { Lock, RefreshCw } from "lucide-react";
import { useMarketStatus } from "../../../hooks/useMarketStatus";
import { useManualTrading } from "../../../features/portfolio/useManualTrading";
import { money } from "../../../lib/format";
import { Button, Change, Skeleton, Toast, cx } from "../../../ui";
import { BuySheet, SellSheet } from "./TradeSheets";
import "./trade.css";

const SESSION_TONE = { market: "up", pre_market: "amber", post_market: "blue", closed: "muted" };

function MarketStrip({ status }) {
  if (!status) return null;
  const tone = SESSION_TONE[status.session] || "muted";
  return (
    <div className={`sb-trade__market sb-trade__market--${tone}`} role="status">
      <span className="sb-trade__mdot" aria-hidden />
      <span className="sb-trade__mlabel">{status.label}</span>
      {status.price_note && <span className="sb-trade__muted">· {status.price_note}</span>}
      <span className="sb-trade__mtime">
        {status.server_time_et}
        {!status.trading_allowed && status.countdown ? ` · opens in ${status.countdown}` : ""}
      </span>
    </div>
  );
}

function PositionCard({ symbol, t }) {
  const p = t.position;
  if (!p) {
    return (
      <div className="sb-trade__card sb-trade__empty">
        <p className="sb-trade__big">You don’t own {symbol}</p>
        <p className="sb-trade__muted">Buy with your paper buying power to open a position.</p>
      </div>
    );
  }
  const ratio = p.avg_buy_price ? t.price / p.avg_buy_price : 1;
  const barTone = ratio >= 1 ? "up" : ratio >= 0.9 ? "amber" : "down";
  return (
    <div className="sb-trade__card">
      <div className="sb-trade__row">
        <span className="sb-trade__muted">Market value</span>
        <span className="sb-trade__muted">Total return</span>
      </div>
      <div className="sb-trade__row">
        <span className="sb-trade__big">{money(p.shares * t.price)}</span>
        <Change amount={t.pnl} pct={t.pnlPct} className="sb-trade__ret" />
      </div>
      <dl className="sb-trade__grid">
        <div><dt>Shares</dt><dd>{Number(p.shares).toFixed(4)}</dd></div>
        <div><dt>Avg cost</dt><dd>{money(p.avg_buy_price)}</dd></div>
        <div><dt>Price now</dt><dd>{money(t.price)}</dd></div>
      </dl>
      <div className="sb-trade__bar" aria-hidden>
        <span className={`sb-trade__fill sb-trade__fill--${barTone}`} style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }} />
      </div>
      <div className="sb-trade__row sb-trade__small sb-trade__muted">
        <span>Avg {money(p.avg_buy_price)}</span><span>Now {money(t.price)}</span>
      </div>
      <p className="sb-trade__small sb-trade__muted">Auto-trade doesn’t manage manual positions, so there’s no automatic stop-loss.</p>
    </div>
  );
}

export default function PositionScreen({ symbol, currentPrice }) {
  const t = useManualTrading(symbol, currentPrice);
  const { status } = useMarketStatus();
  const [sheet, setSheet] = useState(null);
  const canTrade = status?.trading_allowed ?? false;

  const run = async (fn, arg) => { await fn(arg); setSheet(null); };

  if (!t.loaded && !t.error) {
    return (
      <div className="sb-trade" aria-busy="true">
        <Skeleton height={40} radius={10} /><div className="sb-trade__gap" />
        <Skeleton height={180} radius={16} /><div className="sb-trade__gap" />
        <Skeleton height={80} radius={12} />
      </div>
    );
  }
  if (t.error) {
    return (
      <div className="sb-trade sb-trade__center">
        <p className="sb-trade__big">Couldn’t load your portfolio</p>
        <Button variant="secondary" onClick={t.reload}><RefreshCw size={16} aria-hidden /> Try again</Button>
      </div>
    );
  }

  return (
    <div className="sb-trade__wrap">
      <div className="sb-trade">
        <MarketStrip status={status} />
        {!t.hasAgreement && (
          <p className="sb-trade__notice" role="note">
            Accept the paper-trading agreement in <b>Auto-trade</b> to turn on trading.
          </p>
        )}
        <PositionCard symbol={symbol} t={t} />
        <dl className="sb-trade__card sb-trade__wallet">
          <div><dt>Buying power</dt><dd>{money(t.cash)}</dd></div>
          <div><dt>Portfolio value</dt><dd>{money(t.summary.total_value ?? 0)}</dd></div>
        </dl>
        <p className="sb-trade__foot">Paper portfolio · virtual money only · no real funds involved</p>
      </div>

      {t.hasAgreement && (
        <div className="sb-trade__bar-bottom">
          {canTrade ? (
            <>
              <Button block size="lg" disabled={t.cash < 1} onClick={() => setSheet("buy")}>Buy</Button>
              <Button block size="lg" variant="danger" disabled={!t.position} onClick={() => setSheet("sell")}>Sell</Button>
            </>
          ) : (
            <p className="sb-trade__closed">
              <Lock size={16} aria-hidden />
              {status?.countdown
                ? `Trading opens in ${status.countdown}`
                : status?.is_weekend ? "Markets are closed on weekends" : "Trading 7:30 AM – 6:00 PM ET, Mon–Fri"}
            </p>
          )}
        </div>
      )}
      {t.hasAgreement && canTrade && t.cash < 1 && !t.position && (
        <p className={cx("sb-trade__small", "sb-amber", "sb-trade__pad")}>No buying power. Sell a position or lower a strategy’s allocation.</p>
      )}

      {sheet === "buy" && <BuySheet open symbol={symbol} price={t.price} cash={t.cash} busy={t.trading}
                onConfirm={(o) => run(t.buy, o)} onClose={() => setSheet(null)} />}
      {sheet === "sell" && <SellSheet open symbol={symbol} price={t.price} position={t.position} busy={t.trading}
                 onConfirm={(s) => run(t.sell, s)} onClose={() => setSheet(null)} />}
      <Toast tone={t.result?.type === "err" ? "err" : "ok"}>{t.result?.msg}</Toast>
    </div>
  );
}
