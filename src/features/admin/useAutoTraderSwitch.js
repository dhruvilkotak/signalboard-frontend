// features/admin/useAutoTraderSwitch.js — the global auto-trading kill switch.
import { useCallback, useEffect, useState } from "react";
import { getAutoTraderStatus, setKillSwitch } from "../../lib/api";

export function useAutoTraderSwitch() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await getAutoTraderStatus());
    } catch (e) {
      setMsg({ type: "error", text: `Failed to load status: ${e.message}` });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (enabled) => {
    if (!window.confirm(`${enabled ? "Enable" : "Disable"} autonomous trading for ALL users?`)) return;
    setActing(true);
    try {
      await setKillSwitch(enabled);
      await load();
      setMsg({ type: "success", text: `Auto-trader ${enabled ? "enabled" : "disabled"} globally.` });
    } catch (e) {
      setMsg({ type: "error", text: `Failed: ${e.message}` });
    } finally {
      setActing(false);
    }
  };

  return { status, loading, acting, msg, setMsg, load, toggle, isEnabled: status?.enabled ?? true };
}
