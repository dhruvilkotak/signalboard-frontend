// components/admin/InviteManager.jsx — Invite codes: create, list, revoke.
// Desktop view; logic in features/admin/useInvites (phones: InvitesPhone).
import { useState } from "react";
import { inviteStatus, useInvites } from "../../features/admin/useInvites";
import { sectionTitle, form, input, btnPrimary, btnDanger, empty, table, th, tr, td, code } from "./adminStyles";

// ── Invite Manager ────────────────────────────────────────────────────────────
export default function InviteManager() {
  const [email,   setEmail]   = useState("");
  const [notes,   setNotes]   = useState("");
  const { invites, sending: loading, msg, setMsg, send, revoke: revokeInvite } = useInvites();

  async function sendInvite(e) {
    e.preventDefault();
    if (await send(email, notes)) { setEmail(""); setNotes(""); }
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
              const status = inviteStatus(inv);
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
