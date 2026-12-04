// pages/live/StockDetail.jsx — one stock: price header, chart (TradingView),
// Technical, AI Signal, News, Portfolio and Financials.
// Moved out of LiveDashboard.jsx as-is so phones and desktop share it.
// Only additions: the exchange is passed to TradingView, and on narrow
// screens the header wraps and the inner tab row scrolls sideways.
import { useState } from "react";
import NewsTab from "../../components/NewsTab";
import PortfolioTab from "../../components/PortfolioTab";
import SignalTab from "../../components/SignalTab";
import { tvChart, tvFinancials, tvSymInfo, tvTechnical } from "../../features/quotes/tradingview";
import "./StockDetail.css";

const INNER_TABS = [
  { id: "chart",     icon: "📊", label: "Chart"      },
  { id: "technical", icon: "⚡", label: "Technical"  },
  { id: "signal",    icon: "🤖", label: "AI Signal"  },
  { id: "news",      icon: "📰", label: "News"       },
  { id: "portfolio", icon: "💼", label: "Portfolio"  },
  { id: "info",      icon: "ℹ️",  label: "Financials" },
];

const fmtCap = (n) => {
  if (!n) return "—";
  if (n >= 1e12) return `$${(n/1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `$${(n/1e9).toFixed(1)}B`;
  return `$${(n/1e6).toFixed(0)}M`;
};

export default function StockDetail({ symbol, price, isAdmin }) {
  const [innerTab,   setInnerTab]   = useState("chart");
  const [interval,   setIntervalV]  = useState("D");
  const [chartStyle, setChartStyle] = useState("1");
  const ex  = price?.tv_exchange;
  const chg = price?.change_pct ?? 0;
  const up  = chg >= 0;

  return (
    <div className="sb-stockdetail" style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0, background: "#0d1117", color: "#e6edf3" }}>

      {/* Symbol header */}
      <div style={{
        padding: "7px 14px", borderBottom: "1px solid #21262d",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0, background: "#0d1117", flexWrap: "wrap", rowGap: 6,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 18, fontWeight: 700, color: "#e6edf3" }}>
            {symbol}
          </span>
          {price && (
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 24, fontWeight: 700, color: "#e6edf3" }}>
                ${price.price?.toFixed(2)}
              </span>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: up ? "#3fb950" : "#f85149" }}>
                {up ? "+" : ""}{price.change_amt?.toFixed(2)} ({up ? "+" : ""}{chg?.toFixed(2)}%)
              </span>
              {price.market_state && price.market_state !== "REGULAR" && (
                <span style={{
                  fontSize: 9, padding: "2px 6px", borderRadius: 4,
                  background: price.market_state === "PRE" ? "#e3b34120" : price.market_state === "POST" ? "#58a6ff20" : "#6e768120",
                  color: price.market_state === "PRE" ? "#e3b341" : price.market_state === "POST" ? "#58a6ff" : "#6e7681",
                  fontFamily: "'IBM Plex Mono',monospace",
                }}>
                  {price.market_state === "PRE" ? "Pre-Market" : price.market_state === "POST" ? "After Hours" : "Closed"}
                </span>
              )}
            </div>
          )}
        </div>

        {innerTab === "chart" && (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <div style={{ display: "flex", gap: 2, background: "#161b22", borderRadius: 7, padding: 3 }}>
              {[["1","1m"],["5","5m"],["15","15m"],["60","1H"],["D","1D"],["W","1W"],["M","1M"]].map(([val, label]) => (
                <button key={val} onClick={() => setIntervalV(val)} style={{
                  padding: "2px 7px", borderRadius: 4,
                  background: interval === val ? "#21262d" : "transparent",
                  color: interval === val ? "#e6edf3" : "#6e7681",
                  fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, fontWeight: 600,
                }}>{label}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 2, background: "#161b22", borderRadius: 7, padding: 3 }}>
              {[["1","🕯️"],["3","📈"],["8","📊"]].map(([val, icon]) => (
                <button key={val} onClick={() => setChartStyle(val)} style={{
                  padding: "2px 7px", borderRadius: 4, fontSize: 11,
                  background: chartStyle === val ? "#21262d" : "transparent",
                }}>{icon}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Inner tabs */}
      <div style={{
        display: "flex", borderBottom: "1px solid #21262d",
        background: "#0d1117", flexShrink: 0, alignItems: "center",
        overflowX: "auto", scrollbarWidth: "none",
      }}>
        {INNER_TABS.map(tab => (
          <button key={tab.id} onClick={() => setInnerTab(tab.id)} style={{
            padding: "7px 14px", fontSize: 12, whiteSpace: "nowrap", flexShrink: 0,
            fontFamily: "'IBM Plex Sans',sans-serif",
            color: innerTab === tab.id ? "#58a6ff" : "#6e7681",
            borderBottom: innerTab === tab.id ? "2px solid #58a6ff" : "2px solid transparent",
            fontWeight: innerTab === tab.id ? 600 : 400,
            display: "flex", alignItems: "center", gap: 4,
            // Highlight the Signal tab with a subtle glow
            ...(tab.id === "signal" && innerTab !== "signal" ? {
              color: "#e3b341",
              borderBottom: "2px solid transparent",
            } : {}),
            ...(tab.id === "signal" && innerTab === "signal" ? {
              color: "#e3b341",
              borderBottom: "2px solid #e3b341",
            } : {}),
          }}>
            {tab.icon} {tab.label}
          </button>
        ))}
        {price && (
          <div style={{ marginLeft: "auto", display: "flex", gap: 12, padding: "0 14px", alignItems: "center" }}>
            {[
              ["O", `$${price.open?.toFixed(2)}`],
              ["H", `$${price.high?.toFixed(2)}`],
              ["L", `$${price.low?.toFixed(2)}`],
              ["Vol", price.volume ? `${(price.volume/1e6).toFixed(1)}M` : "—"],
              ["Cap", fmtCap(price.mkt_cap)],
            ].map(([l, v]) => (
              <div key={l} style={{ display: "flex", gap: 3, alignItems: "center" }}>
                <span style={{ fontSize: 8, color: "#6e7681", fontFamily: "'IBM Plex Mono',monospace" }}>{l}</span>
                <span style={{ fontSize: 10, color: "#e6edf3", fontFamily: "'IBM Plex Mono',monospace", fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Widget area */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        <div style={{ display: innerTab === "chart"     ? "block" : "none", height: "100%" }}>
          <iframe key={`chart-${symbol}-${interval}-${chartStyle}`} src={tvChart(symbol, ex, interval, chartStyle)} width="100%" height="100%" />
        </div>
        <div style={{ display: innerTab === "technical" ? "block" : "none", height: "100%" }}>
          <iframe key={`tech-${symbol}`} src={tvTechnical(symbol, ex)} width="100%" height="100%" />
        </div>
        {/* ── Signal tab — always mounted so state persists per symbol ── */}
        <div style={{ display: innerTab === "signal" ? "block" : "none", height: "100%" }}>
          <SignalTab
            key={symbol}
            symbol={symbol}
            currentPrice={price?.price}
            isAdmin={isAdmin}
            active={innerTab === "signal"}
            onCancel={() => setInnerTab("chart")}
          />
        </div>
        {/* ── Portfolio tab ── */}
        <div style={{ display: innerTab === "portfolio" ? "block" : "none", height: "100%" }}>
          <PortfolioTab key={symbol} symbol={symbol} currentPrice={price?.price} />
        </div>

        <div style={{ display: innerTab === "news"      ? "block" : "none", height: "100%" }}>
          <NewsTab symbol={symbol} />
        </div>
        <div style={{ display: innerTab === "info" ? "flex" : "none", flexDirection: "column", height: "100%", overflowY: "auto" }}>
          <iframe key={`sinfo-${symbol}`} src={tvSymInfo(symbol, ex)} width="100%" height="160" style={{ flexShrink: 0 }} />
          <iframe key={`fin-${symbol}`}   src={tvFinancials(symbol, ex)} width="100%" height="480" style={{ flexShrink: 0 }} />
          {price && (
            <div style={{ padding: 16 }}>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 8, color: "#6e7681", marginBottom: 10, letterSpacing: 1 }}>LIVE — YAHOO FINANCE</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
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
        </div>
      </div>
    </div>
  );
}
