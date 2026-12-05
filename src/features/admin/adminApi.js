// features/admin/adminApi.js — authenticated calls to /api/admin/* (the admin
// panels used raw fetch; this is the one shared helper).
import { auth } from "../../lib/firebase";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";

export async function adminFetch(path, { method = "POST", body } = {}) {
  const token = await auth.currentUser.getIdToken();
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data.detail;
    throw new Error(typeof d === "string" ? d : d?.message || d?.code || `HTTP ${res.status}`);
  }
  return data;
}

/** Strip a leading ✅/❌/✓/✗ so phone banners can show their own icon. */
export const plainMsg = (text = "") => String(text).replace(/^[\s✅❌✓✗⚠️]+/u, "");
