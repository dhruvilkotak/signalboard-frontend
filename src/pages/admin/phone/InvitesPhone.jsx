// pages/admin/phone/InvitesPhone.jsx — send an invite code by email; list
// invites with their state; revoke unused ones.
import { useState } from "react";
import { inviteStatus, useInvites } from "../../../features/admin/useInvites";
import { Button, Pill } from "../../../ui";
import { Banner, Empty, Field, H2, Item, List } from "./parts";

export default function InvitesPhone() {
  const { invites, sending, msg, setMsg, send, revoke } = useInvites();
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (await send(email, notes)) { setEmail(""); setNotes(""); }
  };

  return (
    <>
      <form onSubmit={submit}>
        <Field label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        <Field label="Note (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Who it’s for" />
        <Button block type="submit" loading={sending} disabled={!email.trim()}>Send invite</Button>
      </form>
      <div className="sb-adm__gap" />
      <Banner msg={msg} onClose={() => setMsg(null)} />

      <H2>All invites ({invites.length})</H2>
      {invites.length === 0 ? <Empty>No invites yet.</Empty> : (
        <List>
          {invites.map((inv) => {
            const st = inviteStatus(inv);
            return (
              <Item key={inv.id} title={inv.email} tag={<Pill tone={st.tone}>{st.label}</Pill>}
                    lines={[`Code ${inv.id}${inv.expires_at ? ` · expires ${inv.expires_at.slice(0, 10)}` : ""}`, inv.notes]}
                    actions={!inv.used && <Button size="sm" variant="ghost" className="sb-down" onClick={() => revoke(inv.id)}>Revoke</Button>} />
            );
          })}
        </List>
      )}
    </>
  );
}
