// components/admin/TickerManager.jsx — Signal tickers: the stocks the scheduled scan covers.
// Desktop view; logic in features/admin/useSignalTickers (phones: TickersPhone).
import { useState } from "react";
import { useSignalTickers } from "../../features/admin/useSignalTickers";
import { title, sectionTitle, form, input, btnPrimary, helpText, tickerGrid, tickerChip, tickerLabel, chipRemove } from "./adminStyles";


// ── Signal Ticker Manager ─────────────────────────────────────────────────────
export default function TickerManager() {
  const [newTicker, setNewTicker] = useState("");
  const { tickers, adding: loading, msg, setMsg, add, remove: removeTicker } = useSignalTickers();

  async function addTicker(e) {
    e.preventDefault();
    if (await add(newTicker)) setNewTicker("");
  }

  return (
    <div>
      <p style={helpText}>
        These tickers always get AI signals on every scheduled job.
        Backend refreshes this list every 60 min — no restart needed.
        Max 50 tickers.
      </p>

      <form onSubmit={addTicker} style={{ ...form, flexDirection: "row", gap: 8 }}>
        <input
          style={{ ...input, flex: 1 }}
          type="text"
          placeholder="Add ticker (e.g. TSLA)"
          value={newTicker}
          onChange={e => setNewTicker(e.target.value.toUpperCase())}
        />
        <button style={btnPrimary} type="submit" disabled={loading}>
          {loading ? "Checking…" : "+ Add"}
        </button>
      </form>

      {msg && (
        <div style={{
          padding:"10px 14px", borderRadius:6, fontSize:13, marginTop:12,
          display:"flex", alignItems:"center", justifyContent:"space-between", gap:12,
          background: msg.type === "success" ? "#0d2e1a" : msg.type === "warning" ? "#2d2010" : "#3d1515",
          border: `1px solid ${msg.type === "success" ? "#3fb950" : msg.type === "warning" ? "#f0a000" : "#f85149"}`,
          color: msg.type === "success" ? "#3fb950" : msg.type === "warning" ? "#f0a000" : "#f85149",
        }}>
          <span>{msg.text}</span>
          <button style={{ background:"none", border:"none", color:"inherit", cursor:"pointer", fontSize:16, padding:0 }}
            onClick={() => setMsg(null)}>✕</button>
        </div>
      )}

      <div style={{ marginTop: "1.5rem" }}>
        <h2 style={sectionTitle}>Current Tickers ({tickers.length}/50)</h2>
        <div style={tickerGrid}>
          {tickers.map(sym => (
            <div key={sym} style={tickerChip}>
              <span style={tickerLabel}>{sym}</span>
              <button
                style={chipRemove}
                onClick={() => removeTicker(sym)}
                title={`Remove ${sym}`}
              >×</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
