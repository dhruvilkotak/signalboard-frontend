// features/admin/useRoles.js — approved users and their role (user / pro).
import { useCallback, useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { adminFetch } from "./adminApi";

export function useRoles() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, "users"), where("status", "==", "approved")));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.email || "").localeCompare(b.email || ""));
      setUsers(list);
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed to load users: ${e.message}` });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setRole = async (u, role) => {
    if (!window.confirm(`Set ${u.name || u.email} to ${role.toUpperCase()}?`)) return;
    setSaving(u.id);
    setMsg(null);
    try {
      await adminFetch(`/api/admin/users/${u.id}/role`, { method: "PUT", body: { role } });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, role } : x)));
      setMsg({ type: "success", text: `✅ ${u.email} is now ${role}.` });
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed: ${e.message}` });
    } finally {
      setSaving(null);
    }
  };

  return { users, loading, saving, msg, setMsg, setRole };
}

export const matchesUser = (u, q) =>
  !q || (u.email || "").toLowerCase().includes(q.toLowerCase()) || (u.name || "").toLowerCase().includes(q.toLowerCase());
