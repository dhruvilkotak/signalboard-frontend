// components/admin/TickerManager.jsx — Signal tickers: the stocks the scheduled scan covers.
// (Moved out of pages/Admin.jsx unchanged; used by desktop and phone Admin.)
import { useState, useEffect } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuthContext } from "../../App";
import { title, sectionTitle, form, input, btnPrimary, helpText, tickerGrid, tickerChip, tickerLabel, chipRemove } from "./adminStyles";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";

// ── Signal Ticker Manager ─────────────────────────────────────────────────────
export default function TickerManager() {
  const [tickers, setTickers] = useState([]);
  const [newTicker, setNewTicker] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [msg,      setMsg]      = useState(null);
  const { user } = useAuthContext();

  const DEFAULT = ["SPY","VOO","JEPI","JEPQ","SCHD","SGOV","MSFT","AAPL","NVDA","GOOGL","AMZN","META","HOOD"];

  useEffect(() => { loadTickers(); }, []);

  async function loadTickers() {
    try {
      const snap = await getDoc(doc(db, "config", "signal_tickers"));
      if (snap.exists()) {
        setTickers(snap.data().symbols || DEFAULT);
      } else {
        setTickers(DEFAULT);
      }
    } catch (e) {
      setTickers(DEFAULT);
    }
  }

  async function saveTickers(newList) {
    await setDoc(doc(db, "config", "signal_tickers"), {
      symbols:      newList,
      updated_at:   serverTimestamp(),
      updated_by:   user.uid,
    });
    setTickers(newList);
  }

  async function addTicker(e) {
    e.preventDefault();
    const sym = newTicker.trim().toUpperCase();
    if (!sym) return;
    if (tickers.includes(sym)) {
      setMsg({ type: "error", text: `${sym} is already in the list.` });
      return;
    }
    if (tickers.length >= 50) {
      setMsg({ type: "error", text: "Maximum 50 tickers allowed." });
      return;
    }
    setLoading(true);
    setMsg(null);
    try {
      // Validate symbol exists
      const res = await fetch(`${API}/api/quote/${sym}`);
      if (!res.ok) throw new Error("Symbol not found");
      const data = await res.json();
      if (!data.price) throw new Error("No price data — invalid symbol");

      const newList = [...tickers, sym];
      await saveTickers(newList);
      setNewTicker("");
      setMsg({ type: "success", text: `${sym} added at $${data.price}` });
    } catch (err) {
      setMsg({ type: "error", text: `${sym}: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function removeTicker(sym) {
    if (!confirm(`Remove ${sym} from signal tickers?`)) return;
    const newList = tickers.filter(t => t !== sym);
    await saveTickers(newList);
    setMsg({ type: "success", text: `${sym} removed.` });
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
