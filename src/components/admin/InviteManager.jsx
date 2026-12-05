// components/admin/InviteManager.jsx — Invite codes: create, list, revoke.
// (Moved out of pages/Admin.jsx unchanged; used by desktop and phone Admin.)
import { useState, useEffect } from "react";
import { collection, doc, getDocs, deleteDoc, query, orderBy } from "firebase/firestore";
import { db, auth } from "../../lib/firebase";
import { useAuthContext } from "../../App";
import { sectionTitle, form, input, btnPrimary, btnDanger, empty, table, th, tr, td, code } from "./adminStyles";

// ── Generate invite code ──────────────────────────────────────────────────────
function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "SB-" + Array.from({length: 5}, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}


// ── Invite Manager ────────────────────────────────────────────────────────────
export default function InviteManager() {
  const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";
  const [email,   setEmail]   = useState("");
  const [notes,   setNotes]   = useState("");
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg,     setMsg]     = useState(null);
  const { user } = useAuthContext();

  useEffect(() => { loadInvites(); }, []);

  async function loadInvites() {
    try {
      const snap = await getDocs(
        query(collection(db, "invites"), orderBy("created_at", "desc"))
      );
      setInvites(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Load invites failed:", e);
    }
  }

  async function sendInvite(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setMsg(null);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API}/api/admin/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ email: email.trim(), notes: notes.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to send invite");

      if (data.email_sent) {
        setMsg({ type: "success", text: `✅ Invite sent! Code: ${data.code} → ${email}` });
      } else {
        setMsg({
          type: "warning",
          text: `✅ Invite created (${data.code}) but email failed to send to ${email}.`,
        });
      }
      setEmail("");
      setNotes("");
      await loadInvites();
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed: ${e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function revokeInvite(code) {
    if (!confirm(`Revoke invite ${code}?`)) return;
    try {
      await deleteDoc(doc(db, "invites", code));
      await loadInvites();
    } catch (e) {
      alert("Failed to revoke: " + e.message);
    }
  }

  function getStatus(invite) {
    if (invite.used) return { label: "Used", color: "#3fb950" };
    if (new Date(invite.expires_at) < new Date()) return { label: "Expired", color: "#f85149" };
    return { label: "Pending", color: "#f0a000" };
  }

  return (
    <div>
      <h2 style={sectionTitle}>Send Invite</h2>
      <form onSubmit={sendInvite} style={form}>
        <input
          style={input}
          type="email"
          placeholder="Email address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <input
          style={input}
          type="text"
          placeholder="Notes (optional)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
        <button style={btnPrimary} type="submit" disabled={loading}>
          {loading ? "Sending…" : "Generate & Send Invite"}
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

      <h2 style={{ ...sectionTitle, marginTop: "2rem" }}>
        All Invites ({invites.length})
      </h2>

      {invites.length === 0 ? (
        <div style={empty}>No invites yet.</div>
      ) : (
        <table style={table}>
          <thead>
            <tr>
              {["Code", "Email", "Status", "Expires", "Notes", "Action"].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invites.map(inv => {
              const status = getStatus(inv);
              return (
                <tr key={inv.id} style={tr}>
                  <td style={td}><code style={code}>{inv.id}</code></td>
                  <td style={td}>{inv.email}</td>
                  <td style={td}>
                    <span style={{ color: status.color, fontWeight: 600, fontSize: 12 }}>
                      {status.label}
                    </span>
                  </td>
                  <td style={td}>{inv.expires_at ? inv.expires_at.slice(0, 10) : "—"}</td>
                  <td style={td}>{inv.notes || "—"}</td>
                  <td style={td}>
                    {!inv.used && (
                      <button
                        style={btnDanger}
                        onClick={() => revokeInvite(inv.id)}
                      >Revoke</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
