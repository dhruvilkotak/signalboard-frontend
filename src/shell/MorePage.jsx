// shell/MorePage.jsx — phone "More" tab: pages that don't fit the tab bar,
// and your account (email, admin, sign out). Plan chips sit under the header.
import { LogOut } from "lucide-react";
import { Pill, RowButton } from "../ui";
import { moreItems } from "./nav";
import "./MorePage.css";

export default function MorePage({ auth, onOpen }) {
  const items = moreItems({ isAdmin: auth.isAdmin });
  return (
    <div className="sb-more">
      <ul className="sb-more__list">
        {items.map(({ id, label, hint, Icon }) => (
          <li key={id}><RowButton icon={Icon} label={label} hint={hint} onClick={() => onOpen(id)} /></li>
        ))}
      </ul>

      <h2 className="sb-more__heading">Account</h2>
      <div className="sb-more__account">
        <span className="sb-more__email">{auth.user.email || auth.user.displayName}</span>
        {auth.isAdmin && <Pill tone="blue">Admin</Pill>}
      </div>
      <div className="sb-more__signout">
        <RowButton icon={LogOut} label="Sign out" tone="danger" onClick={auth.logout} />
      </div>
    </div>
  );
}
