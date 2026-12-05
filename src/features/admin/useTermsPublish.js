// features/admin/useTermsPublish.js — publish this build's Terms version so
// users must accept it (while terms_gate is on).
import { useCallback, useEffect, useState } from "react";
import { TERMS_VERSION } from "../../components/TermsModal";
import { useFlag } from "../../hooks/useFeatureFlags";
import { adminFetch } from "./adminApi";

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";

export function useTermsPublish() {
  const gateOn = useFlag("terms_gate");
  const [current, setCurrent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try { setCurrent(await (await fetch(`${API}/api/legal`)).json()); }
    catch (e) { setMsg({ type: "error", text: `❌ Failed to load: ${e.message}` }); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const published = current?.terms_version;

  /** Resolves true when published (so the summary box can clear). */
  const publish = async (summary) => {
    if (!summary.trim()) {
      setMsg({ type: "error", text: "Write a short summary of what changed — users see it." });
      return false;
    }
    const gateNote = gateOn ? "Every user will have to accept before continuing."
      : "terms_gate is off for you, so users won't be prompted until it's on.";
    if (!window.confirm(`Publish Terms ${TERMS_VERSION}?\n\n${gateNote}`)) return false;
    setSaving(true);
    setMsg(null);
    try {
      await adminFetch("/api/admin/legal/publish", { body: { terms_version: TERMS_VERSION, summary_of_changes: summary.trim() } });
      await load();
      setMsg({ type: "success", text: `✅ Published ${TERMS_VERSION}.` });
      return true;
    } catch (e) {
      setMsg({ type: "error", text: `❌ ${e.message}` });
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { gateOn, current, published, bundleIsNewer: !!published && published !== TERMS_VERSION, saving, msg, setMsg, publish };
}
