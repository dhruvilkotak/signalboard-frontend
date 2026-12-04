// pages/live/FinancialsPanel.jsx — TradingView company info + financials,
// and 8 live stats from our quote. Shared by the desktop panel (4 columns)
// and the phone stock page (2 columns).
import { tvFinancials, tvSymInfo } from "../../features/quotes/tradingview";

export const fmtCap = (n) => {
  if (!n) return "—";
  if (n >= 1e12) return `$${(n/1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `$${(n/1e9).toFixed(1)}B`;
  return `$${(n/1e6).toFixed(0)}M`;
};

export default function FinancialsPanel({ symbol, price, columns = 4 }) {
  const ex  = price?.tv_exchange;
  const chg = price?.change_pct ?? 0;
  return (
    <>
      <iframe key={`sinfo-${symbol}`} src={tvSymInfo(symbol, ex)} width="100%" height="160" style={{ flexShrink: 0 }} />
      <iframe key={`fin-${symbol}`}   src={tvFinancials(symbol, ex)} width="100%" height="480" style={{ flexShrink: 0 }} />
      {price && (
        <div style={{ padding: 16 }}>
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 8, color: "#6e7681", marginBottom: 10, letterSpacing: 1 }}>LIVE — YAHOO FINANCE</div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns},1fr)`, gap: 8 }}>
            {[
              ["Price",      `$${price.price?.toFixed(2)}`],
              ["Change",     `${chg>=0?"+":""}${chg?.toFixed(2)}%`],
              ["Open",       `$${price.open?.toFixed(2)}`],
              ["Prev Close", `$${price.prev_close?.toFixed(2)}`],
              ["High",       `$${price.high?.toFixed(2)}`],
              ["Low",        `$${price.low?.toFixed(2)}`],
              ["Volume",     price.volume ? `${(price.volume/1e6).toFixed(2)}M` : "—"],
              ["Market Cap", fmtCap(price.mkt_cap)],
            ].map(([l, v]) => (
              <div key={l} style={{ background: "#161b22", borderRadius: 8, padding: "8px 10px", border: "1px solid #21262d" }}>
                <div style={{ fontSize: 7, color: "#6e7681", fontFamily: "'IBM Plex Mono',monospace", marginBottom: 3, letterSpacing: 1 }}>{l.toUpperCase()}</div>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, fontWeight: 700, color: "#e6edf3" }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
