// shell/MorePage.jsx — phone "More" tab: pages that don't fit the tab bar,
// and your account (email, admin, sign out). Plan chips sit under the header.
import { ChevronRight, LogOut } from "lucide-react";
import { Pill } from "../ui";
import { moreItems } from "./nav";
import "./MorePage.css";

export default function MorePage({ auth, onOpen }) {
  const items = moreItems({ isAdmin: auth.isAdmin });
  return (
    <div className="sb-more">
      <ul className="sb-more__list">
        {items.map(({ id, label, hint, Icon }) => (
          <li key={id}>
            <button type="button" className="sb-more__row" onClick={() => onOpen(id)}>
              <Icon size={20} aria-hidden className="sb-more__icon" />
              <span className="sb-more__text">
                <span className="sb-more__label">{label}</span>
                <span className="sb-more__hint">{hint}</span>
              </span>
              <ChevronRight size={18} aria-hidden className="sb-more__chev" />
            </button>
          </li>
        ))}
      </ul>

      <h2 className="sb-more__heading">Account</h2>
      <div className="sb-more__account">
        <span className="sb-more__email">{auth.user.email || auth.user.displayName}</span>
        {auth.isAdmin && <Pill tone="blue">Admin</Pill>}
      </div>
      <button type="button" className="sb-more__row sb-more__signout" onClick={auth.logout}>
        <LogOut size={20} aria-hidden className="sb-more__icon" />
        <span className="sb-more__label">Sign out</span>
      </button>
    </div>
  );
}
