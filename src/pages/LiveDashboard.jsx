import { useState, useEffect } from "react";
import SearchBar from "../components/SearchBar";
import { useAuthContext } from "../App";
import { usePrices } from "../features/quotes/usePrices";
import { useFlash } from "../features/quotes/useFlash";
import { breadth, filterSymbols } from "../features/quotes/watchlist";
import StockDetail from "./live/StockDetail";

// ── Ticker row ────────────────────────────────────────────────────────────────
function TickerRow({ symbol, price, selected, onClick, onRemove }) {
  const flash = useFlash(price?.price);
  const chg   = price?.change_pct ?? 0;
  const up    = chg >= 0;
  const [hov, setHov] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding: "9px 12px", cursor: "pointer",
        borderBottom: "1px solid #161b22",
        borderLeft: selected ? "2px solid #58a6ff" : "2px solid transparent",
        background: selected ? "#161b22"
          : flash === "up" ? "#0d2a1a"
          : flash === "dn" ? "#2a0d0d"
          : hov ? "#0d1117" : "transparent",
        transition: "background 0.4s",
      }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, fontWeight: 700, color: "#e6edf3" }}>
            {symbol}
          </div>
          {price && (
            <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#6e7681", marginTop: 1 }}>
              Vol: {price.volume ? `${(price.volume/1e6).toFixed(1)}M` : "—"}
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ textAlign: "right" }}>
            {price ? (
              <>
                <div style={{
                  fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, fontWeight: 700,
                  color: flash === "up" ? "#3fb950" : flash === "dn" ? "#f85149" : "#e6edf3",
                  transition: "color 0.4s",
                }}>${price.price?.toFixed(2)}</div>
                <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: up ? "#3fb950" : "#f85149" }}>
                  {up ? "▲" : "▼"}{Math.abs(chg).toFixed(2)}%
                </div>
              </>
            ) : (
              <div style={{ width: 52, height: 28, background: "#1a1f2e", borderRadius: 4, animation: "shimmer 1.5s infinite" }} />
            )}
          </div>
          {hov && (
            <button onClick={e => { e.stopPropagation(); onRemove(symbol); }} style={{
              width: 18, height: 18, borderRadius: "50%", background: "#f85149",
              border: "none", color: "#fff", fontSize: 11, fontWeight: 700,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}>×</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function LiveDashboard({ watchlist, onAdd, onRemove, onNavigate, tabs, activeTab }) {
  const { prices, status, lastUpdate, refresh } = usePrices(watchlist);
  const { isAdmin } = useAuthContext();
  const [selected,   setSelected]   = useState(watchlist[6] || watchlist[0] || "MSFT");
  const [filter,     setFilter]     = useState("ALL");

  useEffect(() => {
    if (!watchlist.includes(selected) && watchlist.length > 0)
      setSelected(watchlist[0]);
  }, [watchlist]);

  // Reset to chart when switching symbols (don't keep signal tab stale)
  const handleSelectSymbol = (sym) => {
    setSelected(sym);
    // Keep inner tab unless it's signal — signal is per-symbol so keep it
    // so users can quickly compare signals across tickers
  };

  const price = prices[selected];
  const { up: adv, down: dec } = breadth(watchlist, prices);
  const shown = filterSymbols(watchlist, prices, filter);

  return (
    <div style={{ height: "100vh", background: "#0d1117", color: "#e6edf3", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <style>{`
        @keyframes shimmer { 0%,100%{opacity:.3} 50%{opacity:.8} }
        @keyframes blink   { 0%,100%{opacity:1}  50%{opacity:.2} }
        ::-webkit-scrollbar { width:3px; }
        ::-webkit-scrollbar-thumb { background:#21262d; border-radius:2px; }
        button { cursor:pointer; border:none; background:none; font-family:inherit; color:inherit; }
        iframe { display:block; border:none; }
      `}</style>

      {/* ── Top nav ── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 12px", height: 44, flexShrink: 0,
        background: "#010409", borderBottom: "1px solid #21262d", gap: 8,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 13, fontWeight: 700, color: "#e6edf3" }}>
            SIGNAL BOARD
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{
              width: 6, height: 6, borderRadius: "50%",
              background: status === "live" ? "#3fb950" : "#e3b341",
              animation: status === "live" ? "blink 3s infinite" : "none",
            }} />
            <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 8, color: "#6e7681" }}>
              {status.toUpperCase()}
            </span>
          </div>
        </div>

        <SearchBar watchlist={watchlist} onAdd={onAdd} limit={50} />

        <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>
          {tabs?.map(t => (
            <button key={t.id} onClick={() => onNavigate(t.id)} style={{
              display: "flex", alignItems: "center", gap: 4,
              padding: "4px 10px", borderRadius: 6,
              background: t.id === activeTab ? "#1f6feb" : "#161b22",
              color: t.id === activeTab ? "#fff" : "#8b949e",
              fontFamily: "'IBM Plex Mono',monospace", fontSize: 10,
              fontWeight: t.id === activeTab ? 700 : 400,
              border: t.id === activeTab ? "1px solid #1f6feb" : "1px solid #21262d",
            }}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center", flexShrink: 0 }}>
          {[["ADV", adv, "#3fb950"], ["DEC", dec, "#f85149"]].map(([l, v, c]) => (
            <div key={l} style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <span style={{ fontSize: 8, color: "#6e7681", fontFamily: "'IBM Plex Mono',monospace" }}>{l}</span>
              <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, fontWeight: 700, color: c }}>{v}</span>
            </div>
          ))}
          <button onClick={refresh} style={{
            fontSize: 10, color: "#6e7681", fontFamily: "'IBM Plex Mono',monospace",
            background: "#161b22", border: "1px solid #21262d",
            padding: "2px 7px", borderRadius: 5,
          }}>↻</button>
          {lastUpdate && (
            <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 8, color: "#3a4258" }}>
              {lastUpdate.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Left: watchlist */}
        <div style={{ width: 188, borderRight: "1px solid #21262d", display: "flex", flexDirection: "column", flexShrink: 0 }}>
          <div style={{ padding: "6px 8px", borderBottom: "1px solid #21262d", display: "flex", gap: 3 }}>
            {["ALL","STOCK","ETF"].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                flex: 1, padding: "3px 0", borderRadius: 5,
                background: filter === f ? "#1f6feb" : "#161b22",
                color: filter === f ? "#fff" : "#6e7681",
                fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, fontWeight: 700,
              }}>{f}</button>
            ))}
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {watchlist.length === 0 ? (
              <div style={{ padding: 16, textAlign: "center", color: "#6e7681", fontSize: 11, fontFamily: "'IBM Plex Mono',monospace" }}>
                Search and add stocks above
              </div>
            ) : shown.length === 0 ? (
              <div style={{ padding: 16, textAlign: "center", color: "#6e7681", fontSize: 11, fontFamily: "'IBM Plex Mono',monospace" }}>
                No {filter === "ETF" ? "ETFs" : "stocks"} in your watchlist
              </div>
            ) : shown.map(sym => (
              <TickerRow key={sym} symbol={sym} price={prices[sym]}
                selected={selected === sym}
                onClick={() => handleSelectSymbol(sym)}
                onRemove={onRemove}
              />
            ))}
          </div>
          <div style={{
            padding: "5px 10px", borderTop: "1px solid #21262d",
            fontFamily: "'IBM Plex Mono',monospace", fontSize: 8, color: "#3a4258",
            display: "flex", justifyContent: "space-between",
          }}>
            <span>{watchlist.length} tracked</span>
            <span style={{ color: "#58a6ff" }}>Yahoo Finance</span>
          </div>
        </div>

        <StockDetail symbol={selected} price={price} isAdmin={isAdmin} />
      </div>
    </div>
  );
}