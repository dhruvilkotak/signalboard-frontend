// shell/PhoneShell.jsx — phone layout: compact header, plan chips, the page,
// and the bottom tab bar. Pages opened from More get a "‹ More" back link.
// AI Chat opens full screen from the header; closing returns to the last page.
import { useRef } from "react";
import { ChevronLeft } from "lucide-react";
import ChatScreen from "./ChatScreen";
import PhoneHeader from "./PhoneHeader";
import PhoneTabBar from "./PhoneTabBar";
import PlanChips from "./PlanChips";
import { isMoreChild, phoneTabFor } from "./nav";
import "./PhoneShell.css";

export default function PhoneShell({ auth, portfolioValue, connected, tab, onTab, isLocked, onOpenPortfolio, children }) {
  const lastPage = useRef("prices");
  if (tab !== "chat") lastPage.current = tab;

  if (tab === "chat") {
    return <ChatScreen onClose={() => onTab(lastPage.current)}>{children}</ChatScreen>;
  }

  return (
    <div className="sb-pshell">
      <PhoneHeader
        portfolioValue={portfolioValue}
        connected={connected}
        onOpenPortfolio={onOpenPortfolio}
        onOpenChat={() => onTab("chat")}
        chatLocked={isLocked("ai_chat")}
      />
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
