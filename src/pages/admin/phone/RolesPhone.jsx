// pages/admin/phone/RolesPhone.jsx — make approved users Pro (every feature,
// no admin powers) or back to a normal user.
import { useState } from "react";
import { matchesUser, useRoles } from "../../../features/admin/useRoles";
import { useFlag } from "../../../hooks/useFeatureFlags";
import { Button, Pill } from "../../../ui";
import { Banner, Empty, Field, H2, Item, List, Loading, Note } from "./parts";

const ROLE_TONE = { admin: "blue", pro: "brand", user: "neutral" };

export default function RolesPhone() {
  const { users, loading, saving, msg, setMsg, setRole } = useRoles();
  const [q, setQ] = useState("");
  const proFlagOn = useFlag("pro_role");
  const shown = users.filter((u) => matchesUser(u, q));
  const pros = users.filter((u) => u.role === "pro").length;

  return (
    <>
      <Note><b>Pro</b> users get every feature (signals, chat, Auto-trade) with no paywall, but no admin powers.</Note>
      {!proFlagOn && <Banner msg={{ type: "warning", text: "The pro_role flag is off for you, so Pro changes nothing yet. You can still assign it." }} />}
      <Banner msg={msg} onClose={() => setMsg(null)} />
      <Field label="Find a user" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" />
      <H2>Approved users ({users.length}) · Pro {pros}</H2>
      {loading ? <Loading /> : shown.length === 0 ? <Empty>No users match.</Empty> : (
        <List>
          {shown.map((u) => {
            const role = u.role || "user";
            return (
              <Item key={u.id} title={u.name || u.email} tag={<Pill tone={ROLE_TONE[role]}>{role}</Pill>}
                    lines={[u.name && u.email]}
                    actions={role === "admin" ? null : role === "pro"
                      ? <Button size="sm" variant="ghost" className="sb-down" loading={saving === u.id} onClick={() => setRole(u, "user")}>Remove Pro</Button>
                      : <Button size="sm" variant="secondary" loading={saving === u.id} onClick={() => setRole(u, "pro")}>Make Pro</Button>} />
            );
          })}
        </List>
      )}
    </>
  );
}
