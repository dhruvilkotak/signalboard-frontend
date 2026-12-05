// features/admin/usePendingUsers.js — sign-ups waiting for approval.
import { useCallback, useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { adminFetch } from "./adminApi";

export function usePendingUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, "users"), where("status", "==", "pending")));
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const approve = async ({ id: uid, email, name }) => {
    if (!window.confirm(`Approve ${name} (${email})?`)) return;
    try {
      const data = await adminFetch("/api/admin/approve", { body: { uid, email, name } });
      setMsg(data.email_sent
        ? { type: "success", text: `✅ ${name} approved! Email sent to ${email}.` }
        : { type: "warning", text: `✅ ${name} approved but email failed to send.`, action: { label: "Retry Email", uid, email, name } });
      await load();
    } catch (e) {
      setMsg({ type: "error", text: `❌ Approval failed: ${e.message}` });
    }
  };

  const retryEmail = async ({ uid, email, name }) => {
    try {
      const data = await adminFetch("/api/admin/approve", { body: { uid, email, name } });
      setMsg(data.email_sent
        ? { type: "success", text: `✅ Email sent to ${email}.` }
        : { type: "error", text: "❌ Email still failing — check Gmail SMTP config on VM." });
    } catch (e) {
      setMsg({ type: "error", text: `❌ Retry failed: ${e.message}` });
    }
  };

  const reject = async ({ id: uid, email, name }) => {
    if (!window.confirm(`Reject and delete ${name}? This cannot be undone.`)) return;
    try {
      await adminFetch("/api/admin/reject", { body: { uid, email, name } });
      setMsg({ type: "success", text: `${name} rejected.` });
      await load();
    } catch (e) {
      setMsg({ type: "error", text: `Failed: ${e.message}` });
    }
  };

  return { users, loading, msg, setMsg, approve, reject, retryEmail };
}
