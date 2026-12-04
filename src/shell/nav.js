// shell/nav.js — which pages exist and where they sit in each layout.
import { BookOpen, Briefcase, Home, Menu, Repeat2, Settings, Sparkles } from "lucide-react";

// Pages that need a plan feature. Locked ones open the paywall instead.
export const TAB_FEATURE = { signals: "ai_signals", chat: "ai_chat", trader: "autotrader" };

// Desktop: the existing top tab row (unchanged).
export function desktopTabs({ isLocked, isAdmin }) {
  const lock = (feature, label) => (isLocked(feature) ? `🔒 ${label}` : label);
  return [
    { id: "prices",  label: "Live Prices" },
    { id: "manual",  label: "Manual Trades" },
    { id: "signals", label: lock("ai_signals", "AI Signals") },
    { id: "trader",  label: lock("autotrader", "Auto-Trader") },
    { id: "chat",    label: lock("ai_chat", "AI Chat") },
    { id: "guide",   label: "📖 Guide" },
    ...(isAdmin ? [{ id: "admin", label: "⚙ Admin" }] : []),
  ];
}

// Phone: bottom tab bar. AI Chat lives in the header (see PhoneHeader).
export const PHONE_TABS = [
  { id: "prices",  label: "Home",       Icon: Home },
  { id: "manual",  label: "Portfolio",  Icon: Briefcase },
  { id: "signals", label: "Signals",    Icon: Sparkles, feature: "ai_signals" },
  { id: "trader",  label: "Auto-trade", Icon: Repeat2,  feature: "autotrader" },
  { id: "more",    label: "More",       Icon: Menu },
];

// Phone: pages reached from the More screen.
export function moreItems({ isAdmin }) {
  return [
    { id: "guide",  label: "Guide",         hint: "How SignalBoard works",            Icon: BookOpen },
    ...(isAdmin ? [{ id: "admin", label: "Admin", hint: "Users, tickers, settings", Icon: Settings }] : []),
  ];
}

const MORE_PAGES = new Set(["more", "guide", "admin"]);

/** Which bottom tab is highlighted for the open page. */
export const phoneTabFor = (page) => (MORE_PAGES.has(page) ? "more" : page);

/** True for pages opened from More (they get a "‹ More" back link). */
export const isMoreChild = (page) => page !== "more" && MORE_PAGES.has(page);
