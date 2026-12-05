// components/admin/PendingUsers.jsx — Users waiting for approval: approve or reject.
// (Moved out of pages/Admin.jsx unchanged; used by desktop and phone Admin.)
import { useState, useEffect } from "react";
import { db, auth } from "../../lib/firebase";
import { useAuthContext } from "../../App";
import { empty, table, th, tr, td, helpText } from "./adminStyles";

export default function PendingUsers() {
  const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg,     setMsg]     = useState(null);
  const { user: adminUser } = useAuthContext();

  useEffect(() => { loadPending(); }, []);

  async function loadPending() {
    try {
      const { collection, query, where, getDocs } = await import("firebase/firestore");
      const q = query(collection(db, "users"), where("status", "==", "pending"));
      const snap = await getDocs(q);
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function approve(uid, email, name) {
    if (!confirm(`Approve ${name} (${email})?`)) return;
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API}/api/admin/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ uid, email, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to approve user");
      if (data.email_sent) {
        setMsg({ type: "success", text: `✅ ${name} approved! Email sent to ${email}.` });
      } else {
        setMsg({
          type: "warning",
          text: `✅ ${name} approved but email failed to send.`,
          action: { label: "Retry Email", uid, email, name },
        });
      }
      await loadPending();
    } catch (e) {
      setMsg({ type: "error", text: `❌ Approval failed: ${e.message}` });
    }
  }

  async function retryEmail(uid, email, name) {
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API}/api/admin/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ uid, email, name }),
      });
      const data = await res.json();
      if (data.email_sent) {
        setMsg({ type: "success", text: `✅ Email sent to ${email}.` });
      } else {
        setMsg({ type: "error", text: `❌ Email still failing — check Gmail SMTP config on VM.` });
      }
    } catch (e) {
      setMsg({ type: "error", text: `❌ Retry failed: ${e.message}` });
    }
  }

  async function reject(uid, email, name) {
    if (!confirm(`Reject and delete ${name}? This cannot be undone.`)) return;
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API}/api/admin/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ uid, email, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed");
      setMsg({ type: "success", text: `${name} rejected.` });
      await loadPending();
    } catch (e) {
      setMsg({ type: "error", text: `Failed: ${e.message}` });
    }
  }

  if (loading) return <div style={empty}>Loading…</div>;

  return (
    <div>
      <p style={helpText}>
        Users who have signed up and are awaiting your approval.
        Once approved they can sign in and access the dashboard.
      </p>

      {msg && (
        <div style={{
          padding:"10px 14px", borderRadius:6, fontSize:13, marginBottom:16,
          display:"flex", alignItems:"center", justifyContent:"space-between", gap:12,
          background: msg.type === "success" ? "#0d2e1a" : msg.type === "warning" ? "#2d2010" : "#3d1515",
          border: `1px solid ${msg.type === "success" ? "#3fb950" : msg.type === "warning" ? "#f0a000" : "#f85149"}`,
          color: msg.type === "success" ? "#3fb950" : msg.type === "warning" ? "#f0a000" : "#f85149",
        }}>
          <span>{msg.text}</span>
          {msg.action && (
            <button
              style={{ padding:"4px 12px", background:"#238636", border:"1px solid #2ea043",
                borderRadius:4, color:"#fff", fontSize:12, cursor:"pointer", whiteSpace:"nowrap" }}
              onClick={() => retryEmail(msg.action.uid, msg.action.email, msg.action.name)}
            >
              {msg.action.label}
            </button>
          )}
          <button
            style={{ background:"none", border:"none", color:"inherit", cursor:"pointer", fontSize:16, padding:0, flexShrink:0 }}
            onClick={() => setMsg(null)}
          >✕</button>
        </div>
      )}

      {users.length === 0 ? (
        <div style={empty}>No pending users. 🎉</div>
      ) : (
        <table style={table}>
          <thead>
            <tr>
              {["Name", "Email", "Provider", "Reason", "Signed Up", "Actions"].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={tr}>
                <td style={td}>{u.name || "—"}</td>
                <td style={td}>{u.email}</td>
                <td style={td}>
                  <span style={{ fontSize:11, background:"#21262d", padding:"2px 6px", borderRadius:4, color:"#8b949e" }}>
                    {u.provider || "email"}
                  </span>
                </td>
                <td style={{ ...td, maxWidth:200, whiteSpace:"normal" }}>
                  <span style={{ fontSize:12, color:"#8b949e" }}>{u.reason || "—"}</span>
                </td>
                <td style={td}>
                  <span style={{ fontSize:12, color:"#8b949e" }}>
                    {u.created_at?.toDate?.()?.toLocaleDateString() || "—"}
                  </span>
                </td>
                <td style={td}>
                  <div style={{ display:"flex", gap:6 }}>
                    <button
                      style={{ padding:"5px 12px", background:"#238636", border:"1px solid #2ea043", borderRadius:4, color:"#fff", fontSize:12, cursor:"pointer", fontWeight:600 }}
                      onClick={() => approve(u.id, u.email, u.name)}
                    >✓ Approve</button>
                    <button
                      style={{ padding:"5px 10px", background:"transparent", border:"1px solid #f8514960", borderRadius:4, color:"#f85149", fontSize:12, cursor:"pointer" }}
                      onClick={() => reject(u.id, u.email, u.name)}
                    >✕ Reject</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
