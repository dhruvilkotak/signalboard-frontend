// src/components/admin/AnnouncePanel.jsx
// Admin tab: email an update to approved users, using the approval-email look.
// Write plain text: blank line = new section, the first line of a section is
// its heading, "- " lines are bullets, links become clickable. Each email
// starts with "Hi <first name>," automatically.
// Flow: Preview → Send test to me → Send to selected (click twice to confirm).

import { DEFAULT_BODY, DEFAULT_SUBJECT, useAnnounce } from "../../features/admin/useAnnounce";



export default function AnnouncePanel() {
  const a = useAnnounce({ subject: DEFAULT_SUBJECT, body: DEFAULT_BODY });
  const { subject, setSubject, body, setBody, people, emailOk, selected, toggle, all, toggleAll,
          preview, busy, armed, setArmed, msg, setMsg, result, doPreview, doTest, doSend } = a;

  return (
    <div>
      <p style={helpText}>
        Email an update to approved users. It uses the same design as the approval email and starts with
        "Hi &lt;first name&gt;," for each person. Write plain text: a blank line starts a new section, the first
        line of a section becomes its heading, lines starting with "- " become bullets, and links are clickable.
      </p>

      {!emailOk && (
        <div style={{ ...banner, background: "#2a0808", border: "1px solid #f85149", color: "#f85149" }}>
          Email isn't configured on the server (GMAIL_APP_PASSWORD), so sending will fail.
        </div>
      )}
      {msg && (
        <div style={{ ...banner,
          background: msg.type === "success" ? "#0d2a1a" : "#2a0808",
          border: `1px solid ${msg.type === "success" ? "#2ea043" : "#f85149"}`,
          color: msg.type === "success" ? "#3fb950" : "#f85149" }}>
          <span style={{ flex: 1 }}>{msg.text}</span>
          <button style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: 16 }}
            onClick={() => setMsg(null)}>✕</button>
        </div>
      )}

      <h2 style={sectionTitle}>Message</h2>
      <label style={label}>Subject</label>
      <input style={input} value={subject} maxLength={150} onChange={e => setSubject(e.target.value)} />
      <label style={{ ...label, marginTop: 12 }}>Body</label>
      <textarea style={{ ...input, minHeight: 320, fontFamily: "inherit", lineHeight: 1.5, resize: "vertical" }}
        value={body} maxLength={10000} onChange={e => setBody(e.target.value)} />

      <h2 style={{ ...sectionTitle, marginTop: 24 }}>
        Recipients {people && <span style={{ color: "#8b949e", fontWeight: 400 }}>({selected.size} of {people.length} selected)</span>}
      </h2>
      {!people ? <div style={empty}>Loading…</div> : people.length === 0 ? <div style={empty}>No approved users.</div> : (
        <div style={recipBox}>
          <label style={recipRow}>
            <input type="checkbox" checked={all}
              onChange={toggleAll} />
            <span style={{ color: "#e6edf3", fontWeight: 600 }}>All approved users</span>
          </label>
          {people.map(u => (
            <label key={u.uid} style={recipRow}>
              <input type="checkbox" checked={selected.has(u.uid)} onChange={() => toggle(u.uid)} />
              <span style={{ color: "#e6edf3" }}>{u.name || "—"}</span>
              <span style={{ color: "#8b949e" }}>{u.email}</span>
            </label>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
        <button style={btnSecondary} disabled={!!busy} onClick={doPreview}>
          {busy === "preview" ? "Loading…" : "👁 Preview"}
        </button>
        <button style={btnSecondary} disabled={!!busy} onClick={doTest}>
          {busy === "test" ? "Sending…" : "🧪 Send test to me"}
        </button>
        <button style={{ ...(armed ? btnDanger : btnPrimary), opacity: busy || !selected.size ? 0.6 : 1 }}
          disabled={!!busy || !selected.size} onClick={doSend}>
          {busy === "send" ? "Sending…"
            : armed ? `Click again to send to ${selected.size} user${selected.size === 1 ? "" : "s"}`
            : `📣 Send to ${selected.size} selected`}
        </button>
        {armed && <button style={btnGhost} onClick={() => setArmed(false)}>Cancel</button>}
      </div>

      {result && (
        <div style={{ marginTop: 16, fontSize: 13, color: "#8b949e" }}>
          {result.sent.length > 0 && <div>✅ Sent: {result.sent.join(", ")}</div>}
          {result.failed.length > 0 && <div style={{ color: "#f85149" }}>❌ Failed: {result.failed.join(", ")}</div>}
        </div>
      )}

      {preview && (
        <>
          <h2 style={{ ...sectionTitle, marginTop: 24 }}>Preview <span style={{ color: "#8b949e", fontWeight: 400 }}>(shown with your first name)</span></h2>
          <iframe title="Email preview" srcDoc={preview} sandbox=""
            style={{ width: "100%", maxWidth: 640, height: 720, border: "1px solid #30363d", borderRadius: 8, background: "#0d1117" }} />
        </>
      )}
    </div>
  );
}

// ── Styles (same values as Admin.jsx) ─────────────────────────────────────────
const helpText     = { color:"#8b949e", fontSize:13, marginBottom:"1rem", lineHeight:1.6 };
const sectionTitle = { fontSize:15, fontWeight:600, color:"#e6edf3", margin:"0 0 0.75rem" };
const label        = { display:"block", fontSize:11, color:"#8b949e", marginBottom:4 };
const banner       = { padding:"10px 14px", borderRadius:6, fontSize:13, marginBottom:16, display:"flex", alignItems:"center", gap:12 };
const input        = { padding:"9px 12px", background:"#0d1117", border:"1px solid #30363d", borderRadius:6, color:"#e6edf3", fontSize:13, outline:"none", width:"100%", boxSizing:"border-box" };
const recipBox     = { border:"1px solid #30363d", borderRadius:8, padding:"6px 0", maxHeight:280, overflowY:"auto" };
const recipRow     = { display:"flex", alignItems:"center", gap:10, padding:"6px 12px", fontSize:13, cursor:"pointer" };
const btnPrimary   = { padding:"9px 16px", background:"#238636", border:"1px solid #2ea043", borderRadius:6, color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" };
const btnSecondary = { padding:"9px 16px", background:"#161b22", border:"1px solid #30363d", borderRadius:6, color:"#e6edf3", fontSize:13, cursor:"pointer" };
const btnDanger    = { padding:"9px 16px", background:"#da3633", border:"1px solid #f85149", borderRadius:6, color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" };
const btnGhost     = { padding:"9px 8px", background:"none", border:"none", color:"#8b949e", fontSize:13, cursor:"pointer" };
const empty        = { color:"#8b949e", fontSize:13, padding:"1rem 0" };
