// shell/DesktopShell.jsx — the existing laptop/desktop header + top tabs.
// Moved out of App.jsx as-is: same markup, same styles, same behaviour.
import PlanChips from "./PlanChips";

export default function DesktopShell({ auth, portfolioValue, feed, tabs, tab, onTab, onOpenPortfolio, children }) {
  const tv    = portfolioValue?.total_value    ?? 0;
  const avail = portfolioValue?.available_cash ?? 0;

  return (
    <div style={appWrap}>
      <header style={header}>
        <span style={logoText}>SignalBoard</span>
        <div style={headerRight}>
          {/* Portfolio mini bar */}
          {portfolioValue && (
            <button onClick={onOpenPortfolio} style={portfolioBar} title="Open your portfolio">
              <span style={{ fontSize: 12 }}>💼</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#e6edf3", fontFamily: "'Space Mono',monospace" }}>
                ${tv.toFixed(2)}
              </span>
              <span style={{ fontSize: 10, color: "#6e7681", fontFamily: "'Space Mono',monospace" }}>
                Cash: ${avail.toFixed(0)}
              </span>
              <span style={{ fontSize: 9, color: "#6e7681", fontFamily: "'Space Mono',monospace" }}>PAPER</span>
            </button>
          )}
          <PlanChips />
          <span style={wsStatus} title={feed.aria}>{feed.emoji} {feed.label}</span>
          {auth.idleWarning && (
            <span style={{ fontSize:11, color:"#f0a000", background:"#f0a00015", border:"1px solid #f0a00040", borderRadius:4, padding:"2px 8px" }}>
              ⏱ Signing out in 5 min
            </span>
          )}
          {auth.isAdmin && <span style={adminBadge}>Admin</span>}
          <span style={userEmail}>{auth.user.email || auth.user.displayName}</span>
          <button style={logoutBtn} onClick={auth.logout}>Sign out</button>
        </div>
      </header>

      <nav style={tabBar}>
        {tabs.map(t => (
          <button key={t.id} style={{ ...tabBtn, ...(tab === t.id ? tabBtnActive : {}) }} onClick={() => onTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>

      <main style={main}>{children}</main>
    </div>
  );
}

const appWrap      = { minHeight:"100vh", display:"flex", flexDirection:"column", background:"var(--color-bg,#0d1117)", color:"var(--color-text,#e6edf3)" };
const header       = { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 1.5rem", height:52, borderBottom:"1px solid var(--color-border,#30363d)", background:"var(--color-surface,#161b22)", flexShrink:0 };
const logoText     = { fontSize:18, fontWeight:700, color:"var(--color-text,#e6edf3)", letterSpacing:"-0.5px" };
const headerRight  = { display:"flex", alignItems:"center", gap:10 };
const wsStatus     = { fontSize:12 };
const adminBadge   = { fontSize:11, background:"#388bfd22", border:"1px solid #388bfd55", color:"#58a6ff", borderRadius:4, padding:"2px 7px", fontWeight:600 };
const userEmail    = { fontSize:12, color:"#8b949e", maxWidth:160, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" };
const logoutBtn    = { padding:"4px 10px", background:"transparent", border:"1px solid #30363d", borderRadius:6, color:"#8b949e", fontSize:12, cursor:"pointer" };
const tabBar       = { display:"flex", borderBottom:"1px solid var(--color-border,#30363d)", background:"var(--color-surface,#161b22)", padding:"0 1rem", flexShrink:0 };
const tabBtn       = { padding:"10px 16px", border:"none", borderBottom:"2px solid transparent", background:"transparent", color:"#8b949e", fontSize:13, fontWeight:500, cursor:"pointer", transition:"all 0.15s" };
const tabBtnActive = { color:"#e6edf3", borderBottomColor:"#2ea043" };
const main         = { flex:1, overflow:"auto", padding:"1.5rem" };
const portfolioBar = { display:"flex", alignItems:"center", gap:6, background:"#0d1117", border:"1px solid #30363d", borderRadius:7, padding:"4px 12px", cursor:"pointer", transition:"border-color 0.15s" };
