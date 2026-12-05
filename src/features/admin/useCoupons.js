// features/admin/useCoupons.js — create, list, copy and deactivate coupons.
import { useCallback, useEffect, useState } from "react";
import { createCoupon, deactivateCoupon, getCoupons } from "../../lib/api";

export const EMPTY_COUPON = { duration_days: 30, max_redemptions: 1, expires_in_days: 30, note: "", code: "" };
export const COUPON_TONE = { active: "up", used_up: "amber", expired: "neutral", inactive: "down" };
const errText = (e) => e.detail?.message || e.message;

export function useCoupons() {
  const [coupons, setCoupons] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try { setCoupons((await getCoupons()).coupons); }
    catch (e) { setMsg({ type: "error", text: `❌ Failed to load: ${errText(e)}` }); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const copy = (code, text = `📋 Copied ${code}`) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setMsg({ type: "success", text });
  };

  /** form: EMPTY_COUPON shape. Resolves true when created. */
  const create = async (form) => {
    setSaving(true);
    setMsg(null);
    const num = (v) => (v === "" || v === null ? null : Number(v));
    try {
      const c = await createCoupon({
        duration_days: Number(form.duration_days), max_redemptions: num(form.max_redemptions),
        expires_in_days: num(form.expires_in_days), note: form.note,
        ...(form.code.trim() ? { code: form.code.trim() } : {}),
      });
      await load();
      copy(c.code, `✅ Created ${c.code} (copied to clipboard).`);
      return true;
    } catch (e) {
      setMsg({ type: "error", text: `❌ ${errText(e)}` });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (code) => {
    if (!window.confirm(`Deactivate ${code}? People who already redeemed it keep their access.`)) return;
    try {
      await deactivateCoupon(code);
      await load();
      setMsg({ type: "success", text: `${code} deactivated.` });
    } catch (e) {
      setMsg({ type: "error", text: `❌ ${errText(e)}` });
    }
  };

  return { coupons, saving, msg, setMsg, create, deactivate, copy };
}
