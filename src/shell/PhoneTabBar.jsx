// shell/PhoneTabBar.jsx — bottom tab bar on phones.
// Locked tabs show a small lock; tapping them still goes through onTab,
// which opens the paywall exactly like the desktop tabs do.
import { Lock } from "lucide-react";
import { cx } from "../ui";
import { PHONE_TABS } from "./nav";
import "./PhoneTabBar.css";

export default function PhoneTabBar({ active, onTab, isLocked }) {
  return (
    <nav className="sb-tabbar" aria-label="Main">
      {PHONE_TABS.map(({ id, label, Icon, feature }) => {
        const locked = feature ? isLocked(feature) : false;
        const current = active === id;
        return (
          <button
            key={id}
            type="button"
            className={cx("sb-tabbar__item", current && "is-active")}
            aria-current={current ? "page" : undefined}
            aria-label={locked ? `${label} (locked)` : label}
            onClick={() => onTab(id)}
          >
            <span className="sb-tabbar__icon">
              <Icon size={22} strokeWidth={current ? 2.4 : 1.8} aria-hidden />
              {locked && <Lock className="sb-tabbar__lock" size={11} strokeWidth={2.6} aria-hidden />}
            </span>
            <span className="sb-tabbar__label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
