// features/admin/useAdminBadges.js — small live states for the phone Admin
// menu: pending sign-ups, signal engine state, auto-trading on/off. Loaded
// once when the menu opens; any that fail just show no badge.
import { useCallback, useEffect, useState } from "react";
import { getAutoTraderStatus, getSignalJobStatus } from "../../lib/api";

async function pendingCount() {
  const [{ collection, getDocs, query, where }, { db }] = await Promise.all([
    import("firebase/firestore"), import("../../lib/firebase"),
  ]);
  const snap = await getDocs(query(collection(db, "users"), where("status", "==", "pending")));
  return snap.size;
}

const ENGINE = { running: ["Running", "amber"], complete: ["Done", "up"], failed: ["Failed", "down"], idle: ["Idle", "neutral"] };

export function useAdminBadges() {
  const [b, setB] = useState({});
  const load = useCallback(() => {
    pendingCount().then((n) => setB((x) => ({ ...x, pending: n > 0 ? [String(n), "down"] : null }))).catch(() => {});
    getSignalJobStatus().then((d) => setB((x) => ({ ...x, engine: ENGINE[d?.job?.status] ?? null }))).catch(() => {});
    getAutoTraderStatus().then((s) => setB((x) => ({ ...x, autotrader: (s?.enabled ?? true) ? ["On", "up"] : ["Off", "down"] }))).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  return { badges: b, reload: load };
}
