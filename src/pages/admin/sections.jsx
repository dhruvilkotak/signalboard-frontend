// pages/admin/sections.js — every admin section once: desktop shows them as
// tabs, phones as a grouped menu. Panels are lazy-free plain components.
import { Crown, Flag, FileText, Link2, ListChecks, Mail, Megaphone, Bot, Search, Ticket, UserPlus } from "lucide-react";
import AnnouncePanel from "../../components/admin/AnnouncePanel";
import AutoTraderAdmin from "../../components/admin/AutoTraderAdmin";
import CouponsPanel from "../../components/admin/CouponsPanel";
import FeatureFlagsPanel from "../../components/admin/FeatureFlagsPanel";
import InviteManager from "../../components/admin/InviteManager";
import LegalAdminPanel from "../../components/admin/LegalAdminPanel";
import PendingUsers from "../../components/admin/PendingUsers";
import QuickLinks from "../../components/admin/QuickLinks";
import RolesPanel from "../../components/admin/RolesPanel";
import SignalEngineControl from "../../components/admin/SignalEngineControl";
import TickerManager from "../../components/admin/TickerManager";
import AnnouncePhone from "./phone/AnnouncePhone";
import AutoTraderPhone from "./phone/AutoTraderPhone";
import CouponsPhone from "./phone/CouponsPhone";
import FlagsPhone from "./phone/FlagsPhone";
import LinksPhone from "./phone/LinksPhone";
import TermsPhone from "./phone/TermsPhone";
import TickersPhone from "./phone/TickersPhone";
import EnginePhone from "./phone/EnginePhone";
import InvitesPhone from "./phone/InvitesPhone";
import PendingUsersPhone from "./phone/PendingUsersPhone";
import RolesPhone from "./phone/RolesPhone";

const Engine = () => <SignalEngineControl showRefresh={false} />;

export const ADMIN_GROUPS = ["People", "Signals and trading", "App"];

// tab: the desktop tab label (unchanged); label/hint/Icon: the phone menu row;
// PhonePanel: a phone-styled version where there is one (same hooks as Panel)
export const ADMIN_SECTIONS = [
  { id: "pending",    tab: "👤 Pending Users",  label: "Pending users",  hint: "Approve sign-ups",          Icon: UserPlus,   group: "People",              Panel: PendingUsers, PhonePanel: PendingUsersPhone },
  { id: "invites",    tab: "📨 Invites",        label: "Invites",        hint: "Invite codes by email",     Icon: Mail,       group: "People",              Panel: InviteManager, PhonePanel: InvitesPhone },
  { id: "roles",      tab: "👑 Roles",          label: "Roles",          hint: "Admins and plans",          Icon: Crown,      group: "People",              Panel: RolesPanel, PhonePanel: RolesPhone },
  { id: "engine",     tab: "🔍 Signal Engine",  label: "Signal engine",  hint: "Run the scan, reset cache", Icon: Search,     group: "Signals and trading", Panel: Engine, PhonePanel: EnginePhone },
  { id: "tickers",    tab: "📈 Signal Tickers", label: "Signal tickers", hint: "Stocks the scan covers",    Icon: ListChecks, group: "Signals and trading", Panel: TickerManager, PhonePanel: TickersPhone },
  { id: "autotrader", tab: "🤖 Auto-Trader",    label: "Auto-trader",    hint: "Global kill switch",        Icon: Bot,        group: "Signals and trading", Panel: AutoTraderAdmin, PhonePanel: AutoTraderPhone },
  { id: "flags",      tab: "🚩 Feature Flags",  label: "Feature flags",  hint: "Turn features on and off",  Icon: Flag,       group: "App",                 Panel: FeatureFlagsPanel, PhonePanel: FlagsPhone },
  { id: "coupons",    tab: "🎟 Coupons",        label: "Coupons",        hint: "Create and track codes",    Icon: Ticket,     group: "App",                 Panel: CouponsPanel, PhonePanel: CouponsPhone },
  { id: "announce",   tab: "📣 Announce",       label: "Announce",       hint: "Message all users",         Icon: Megaphone,  group: "App",                 Panel: AnnouncePanel, PhonePanel: AnnouncePhone },
  { id: "legal",      tab: "📜 Terms",          label: "Terms",          hint: "Terms version and text",    Icon: FileText,   group: "App",                 Panel: LegalAdminPanel, PhonePanel: TermsPhone },
  { id: "links",      tab: "🔗 Quick Links",    label: "Quick links",    hint: "Consoles and dashboards",   Icon: Link2,      group: "App",                 Panel: QuickLinks, PhonePanel: LinksPhone },
];

// Desktop keeps its original tab order.
export const DESKTOP_ORDER = ["pending", "invites", "tickers", "engine", "links", "autotrader", "flags", "legal", "roles", "coupons", "announce"];
export const sectionById = (id) => ADMIN_SECTIONS.find((s) => s.id === id);
