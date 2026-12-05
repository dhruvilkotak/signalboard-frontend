// features/admin/useFeatureFlagsAdmin.js — each flag's mode (off / allowlist
// / on) and allowlist UIDs; edits are drafts until saved.
import { useCallback, useEffect, useState } from "react";
import { useFeatureFlagStore } from "../../hooks/useFeatureFlags";
import { auth } from "../../lib/firebase";
import { adminFetch } from "./adminApi";

export const FLAG_DESCRIPTIONS = {
  pro_role: "Pro role: all features, no admin powers",
  terms_gate: "Users must accept the latest Terms version",
  paywall: "On-demand: free/trial 5 total, paid/Pro/coupon 5 per week",
  trial: "7-day trial of AI Signals, AI chat, Auto-Trader",
  billing: "Pricing page, Stripe checkout and portal",
  coupons: "Coupon code redemption",
  autotrader_liquidation: "Convert Auto-Trader holdings to cash when access ends",
};

export const parseUids = (text) => [...new Set(text.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean))];

export function useFeatureFlagsAdmin() {
  const [flags, setFlags] = useState(null);
  const [modes, setModes] = useState(["off", "allowlist", "on"]);
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState(null);
  const [msg, setMsg] = useState(null);
  const refreshMine = useFeatureFlagStore((s) => s.fetchFlags);

  const load = useCallback(async () => {
    try {
      const data = await adminFetch("/api/admin/feature-flags", { method: "GET" });
      setFlags(data.flags);
      if (data.modes) setModes(data.modes);
      setDrafts(Object.fromEntries(Object.entries(data.flags).map(([k, v]) => [k, { mode: v.mode, uidsText: (v.uids || []).join("\n") }])));
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed to load flags: ${e.message}` });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const draft = (name) => drafts[name] || { mode: "off", uidsText: "" };
  const setDraft = (name, patch) => setDrafts((d) => ({ ...d, [name]: { ...draft(name), ...patch } }));
  const isDirty = (name) => {
    const d = draft(name), saved = flags?.[name] || {};
    return d.mode !== saved.mode || parseUids(d.uidsText).join() !== (saved.uids || []).join();
  };

  const save = async (name) => {
    const d = draft(name);
    if (d.mode === "on" && !window.confirm(`Turn "${name}" ON for every user?`)) return;
    setSaving(name);
    setMsg(null);
    try {
      await adminFetch(`/api/admin/feature-flags/${name}`, { method: "PUT", body: { mode: d.mode, uids: parseUids(d.uidsText) } });
      await load();
      refreshMine?.();
      setMsg({ type: "success", text: `✅ ${name} → ${d.mode}. Applies within 60s.` });
    } catch (e) {
      setMsg({ type: "error", text: `❌ Failed to save ${name}: ${e.message}` });
    } finally {
      setSaving(null);
    }
  };

  const addMe = (name) => {
    const me = auth.currentUser?.uid;
    if (!me) return;
    const uids = parseUids(draft(name).uidsText);
    if (!uids.includes(me)) uids.push(me);
    setDraft(name, { uidsText: uids.join("\n") });
  };

  return { flags, modes, draft, setDraft, isDirty, saving, msg, setMsg, save, addMe };
}
