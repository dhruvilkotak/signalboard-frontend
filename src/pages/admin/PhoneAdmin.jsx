// pages/admin/PhoneAdmin.jsx — Admin on phones: sections grouped as a menu
// (with live badges); each opens full screen with a back arrow. The panels
// are the same ones desktop uses.
import { useState } from "react";
import { useAuthContext } from "../../App";
import { useAdminBadges } from "../../features/admin/useAdminBadges";
import FullScreen from "../../shell/FullScreen";
import { Pill, RowButton } from "../../ui";
import { ADMIN_GROUPS, ADMIN_SECTIONS, sectionById } from "./sections";
import "../../shell/MorePage.css";
import "../stock/trade/trade.css";
import "./admin.css";

export default function PhoneAdmin() {
  const { user } = useAuthContext();
  const { badges, reload } = useAdminBadges();
  const [open, setOpen] = useState(null);
  const section = open && sectionById(open);

  return (
    <div className="sb-more sb-adm">
      <h1 className="sb-adm__h1">Admin</h1>
      <p className="sb-adm__who">{user?.email}</p>

      {ADMIN_GROUPS.map((g) => (
        <section key={g} aria-labelledby={`adm-${g}`}>
          <h2 id={`adm-${g}`} className="sb-more__heading">{g}</h2>
          <ul className="sb-more__list">
            {ADMIN_SECTIONS.filter((s) => s.group === g).map(({ id, label, hint, Icon }) => {
              const bd = badges[id];
              return (
                <li key={id}>
                  <RowButton icon={Icon} label={label} hint={hint} onClick={() => setOpen(id)}
                             value={bd ? <Pill tone={bd[1]}>{bd[0]}</Pill> : null} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {section && (
        <FullScreen title={section.label} back onClose={() => { setOpen(null); reload(); }} closeLabel="Back to Admin">
          <div className="sb-adm__panel">{section.PhonePanel ? <section.PhonePanel /> : <section.Panel />}</div>
        </FullScreen>
      )}
    </div>
  );
}
