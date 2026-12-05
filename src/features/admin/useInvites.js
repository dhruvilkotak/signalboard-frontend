// features/admin/useInvites.js — invite codes: send, list, revoke.
import { useCallback, useEffect, useState } from "react";
import { collection, deleteDoc, doc, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { adminFetch } from "./adminApi";

/** used | expired | pending */
export function inviteStatus(inv, now = new Date()) {
  if (inv.used) return { id: "used", label: "Used", color: "#3fb950", tone: "up" };
  if (new Date(inv.expires_at) < now) return { id: "expired", label: "Expired", color: "#f85149", tone: "down" };
  return { id: "pending", label: "Pending", color: "#f0a000", tone: "amber" };
}

export function useInvites() {
  const [invites, setInvites] = useState([]);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, "invites"), orderBy("created_at", "desc")));
      setInvites(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Load invites failed:", e);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  /** Resolves true when the invite was created (so the form can clear). */
  const send = async (email, notes = "") => {
    if (!email.trim()) return false;
    setSending(true);
    setMsg(null);
    try {
      const data = await adminFetch("/api/admin/invite", { body: { email: email.trim(), notes: notes.trim() } });
      setMsg(data.email_sent
        ? { type: "success", text: `✅ Invite sent! Code: ${data.code} → ${email}` }
        : { type: "warning", text: `✅ Invite created (${data.code}) but email failed to send to ${email}.` });
      await load();
      return true;
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed: ${e.message}` });
      return false;
    } finally {
      setSending(false);
    }
  };

  const revoke = async (code) => {
    if (!window.confirm(`Revoke invite ${code}?`)) return;
    try {
      await deleteDoc(doc(db, "invites", code));
      await load();
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed to revoke: ${e.message}` });
    }
  };

  return { invites, sending, msg, setMsg, send, revoke };
}
