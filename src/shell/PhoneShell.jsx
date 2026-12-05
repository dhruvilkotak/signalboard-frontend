// shell/PhoneShell.jsx — phone layout: compact header, plan chips, the page,
// and the bottom tab bar. Pages opened from More get a "‹ More" back link.
// Chat is a tab: its page gets a fixed height so the message box sits just
// above the tab bar.
import { ChevronLeft } from "lucide-react";
import { cx } from "../ui";
import PhoneHeader from "./PhoneHeader";
import PhoneTabBar from "./PhoneTabBar";
import PlanChips from "./PlanChips";
import { isMoreChild, phoneTabFor } from "./nav";
import "./PhoneShell.css";

export default function PhoneShell({ auth, portfolioValue, feed, tab, onTab, isLocked, onOpenPortfolio, children }) {
  const fixed = tab === "chat";
  return (
    <div className={cx("sb-pshell", fixed && "is-fixed")}>
      {/* On Home the big live total is right there, so the pill would only repeat it */}
      <PhoneHeader portfolioValue={tab === "prices" ? null : portfolioValue} feed={feed} onOpenPortfolio={onOpenPortfolio} />
      <div className="sb-pshell__chips"><PlanChips /></div>
      {auth.idleWarning && <div className="sb-pshell__idle" role="alert">⏱ Signing out in 5 min</div>}

      <main className="sb-pshell__main">
        {isMoreChild(tab) && (
          <button type="button" className="sb-pshell__back" onClick={() => onTab("more")} aria-label="Back to More">
            <ChevronLeft size={18} aria-hidden /> More
          </button>
        )}
        {children}
      </main>

      <PhoneTabBar active={phoneTabFor(tab)} onTab={onTab} isLocked={isLocked} />
    </div>
  );
}
