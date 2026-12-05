// components/admin/QuickLinks.jsx — Quick links to the consoles the admin uses.
// (Moved out of pages/Admin.jsx unchanged; used by desktop and phone Admin.)
import { helpText, linksGrid, linkCard } from "./adminStyles";

// ── Quick Links ───────────────────────────────────────────────────────────────
export default function QuickLinks() {
  const links = [
    { label: "Firebase Console",   url: "https://console.firebase.google.com/project/signalboard-bc35e", icon: "🔥" },
    { label: "Firestore Database",  url: "https://console.firebase.google.com/project/signalboard-bc35e/firestore", icon: "🗄" },
    { label: "Firebase Auth Users", url: "https://console.firebase.google.com/project/signalboard-bc35e/authentication/users", icon: "👥" },
    { label: "GCP Console",         url: "https://console.cloud.google.com/compute/instances?project=signalboard", icon: "☁️" },
    { label: "Anthropic Usage",     url: "https://platform.anthropic.com/settings/usage", icon: "🤖" },
    { label: "Vercel Dashboard",    url: "https://vercel.com/dhruvil-kotak-s-projects/signalboard-frontend", icon: "▲" },
    { label: "GitHub Backend",      url: "https://github.com/dhruvilkotak/signalboard-backend/issues", icon: "⚙️" },
    { label: "GitHub Frontend",     url: "https://github.com/dhruvilkotak/signalboard-frontend/issues", icon: "🖥" },
    { label: "UptimeRobot",         url: "https://uptimerobot.com", icon: "📡" },
    { label: "DuckDNS",             url: "https://duckdns.org", icon: "🌐" },
  ];

  return (
    <div>
      <p style={helpText}>Quick access to all admin resources.</p>
      <div style={linksGrid}>
        {links.map(l => (
          <a key={l.url} href={l.url} target="_blank" rel="noreferrer" style={linkCard}>
            <span style={{ fontSize: 24 }}>{l.icon}</span>
            <span style={{ fontSize: 13, color: "#e6edf3", fontWeight: 500 }}>{l.label}</span>
            <span style={{ fontSize: 11, color: "#8b949e" }}>↗</span>
          </a>
        ))}
      </div>
    </div>
  );
}
