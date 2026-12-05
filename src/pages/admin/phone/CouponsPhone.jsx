// pages/admin/phone/CouponsPhone.jsx — create coupon codes (full access for
// N days) and manage them: copy, see uses, deactivate.
import { useState } from "react";
import { Copy } from "lucide-react";
import { COUPON_TONE, EMPTY_COUPON, useCoupons } from "../../../features/admin/useCoupons";
import { useFlag } from "../../../hooks/useFeatureFlags";
import { Button, Pill } from "../../../ui";
import { Banner, Empty, Field, H2, Item, List, Loading, Note } from "./parts";

export default function CouponsPhone() {
  const on = useFlag("coupons");
  const c = useCoupons();
  const [form, setForm] = useState(EMPTY_COUPON);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === "code" ? e.target.value.toUpperCase() : e.target.value }));
  const submit = async (e) => { e.preventDefault(); if (await c.create(form)) setForm(EMPTY_COUPON); };

  return (
    <>
      <Note>A coupon gives every feature for its length, no card needed. A second code adds its days on top. Leave Max uses or Expires empty for unlimited / never.</Note>
      {!on && <Banner msg={{ type: "warning", text: "The coupons flag is off for you, so redeeming is off. You can still create codes." }} />}
      <Banner msg={c.msg} onClose={() => c.setMsg(null)} />

      <H2>New coupon</H2>
      <form onSubmit={submit}>
        <div className="sb-adm__two">
          <Field label="Access (days)" type="number" min="1" max="365" required inputMode="numeric" value={form.duration_days} onChange={set("duration_days")} />
          <Field label="Max uses" type="number" min="1" max="1000" inputMode="numeric" placeholder="unlimited" value={form.max_redemptions ?? ""} onChange={set("max_redemptions")} />
          <Field label="Expires in (days)" type="number" min="1" max="365" inputMode="numeric" placeholder="never" value={form.expires_in_days ?? ""} onChange={set("expires_in_days")} />
          <Field label="Custom code" placeholder="auto" value={form.code} onChange={set("code")} />
        </div>
        <Field label="Note (who it’s for)" placeholder="Mom, family group…" value={form.note} onChange={set("note")} />
        <Button block type="submit" loading={c.saving}>Create code</Button>
      </form>

      <H2>All coupons ({c.coupons?.length ?? "…"})</H2>
      {!c.coupons ? <Loading /> : c.coupons.length === 0 ? <Empty>No coupons yet.</Empty> : (
        <List>
          {c.coupons.map((x) => (
            <Item key={x.code}
                  title={<button type="button" className="sb-adm__copy" onClick={() => c.copy(x.code)} aria-label={`Copy ${x.code}`}>
                           <code className="sb-adm__code">{x.code}</code><Copy size={14} aria-hidden />
                         </button>}
                  tag={<Pill tone={COUPON_TONE[x.status] || "neutral"}>{x.status.replace("_", " ")}</Pill>}
                  lines={[`${x.duration_days} days · used ${x.redeemed_count} / ${x.max_redemptions ?? "∞"} · ${x.expires_at ? `expires ${new Date(x.expires_at).toLocaleDateString()}` : "never expires"}`, x.note]}
                  actions={x.status === "active" && <Button size="sm" variant="ghost" className="sb-down" onClick={() => c.deactivate(x.code)}>Deactivate</Button>} />
          ))}
        </List>
      )}
    </>
  );
}
