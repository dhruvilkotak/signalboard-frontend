// src/pages/Admin.jsx — admin portal. Desktop: the original tab row.
// Phones: a grouped menu where each section opens full screen (PhoneAdmin).
// The sections themselves live in components/admin/ (see pages/admin/sections).
import { useState } from "react";
import { useAuthContext } from "../App";
import { useIsPhone } from "../hooks/useMediaQuery";
import { badge, content, header, tabBar, tabBtn, tabBtnActive, title, wrap } from "../components/admin/adminStyles";
import PhoneAdmin from "./admin/PhoneAdmin";
import { DESKTOP_ORDER, sectionById } from "./admin/sections";

export default function Admin() {
  const isPhone = useIsPhone();
  return isPhone ? <PhoneAdmin /> : <DesktopAdmin />;
}

function DesktopAdmin() {
  const { user } = useAuthContext();
  const [activeTab, setActiveTab] = useState("pending");
  const Panel = sectionById(activeTab)?.Panel;

  return (
    <div style={wrap}>
      <div style={header}>
        <h1 style={title}>⚙ Admin Panel</h1>
        <span style={badge}>{user?.email}</span>
      </div>

      {/* Sub-tabs */}
      <div style={tabBar}>
        {DESKTOP_ORDER.map(sectionById).map(t => (
          <button
            key={t.id}
            style={{ ...tabBtn, ...(activeTab === t.id ? tabBtnActive : {}) }}
            onClick={() => setActiveTab(t.id)}
          >{t.tab}</button>
        ))}
      </div>

      <div style={content}>{Panel && <Panel />}</div>
    </div>
  );
}
