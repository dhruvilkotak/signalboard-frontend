import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Plan chips read live access data; stub them so shell tests stay focused.
vi.mock("./PlanChips", () => ({ default: () => <span>plan-chip</span> }));

import DesktopShell from "./DesktopShell";
import MorePage from "./MorePage";
import PhoneHeader from "./PhoneHeader";
import PhoneShell from "./PhoneShell";
import PhoneTabBar from "./PhoneTabBar";
import { PHONE_PAGE_FOR, PHONE_TABS, desktopTabs, isMoreChild, moreItems, phoneTabFor } from "./nav";
import { feedStatus } from "./feedStatus";

const auth = (over = {}) => ({
  user: { email: "me@example.com" }, isAdmin: false, idleWarning: false, logout: vi.fn(), ...over,
});
const unlocked = () => false;

describe("nav", () => {
  it("maps pages opened from More to the More tab", () => {
    expect(phoneTabFor("prices")).toBe("prices");
    expect(phoneTabFor("chat")).toBe("chat");
    expect(phoneTabFor("manual")).toBe("manual");
    for (const p of ["more", "guide", "admin"]) expect(phoneTabFor(p)).toBe("more");
    expect(isMoreChild("guide")).toBe(true);
    expect(isMoreChild("manual")).toBe(false);
    expect(isMoreChild("more")).toBe(false);
  });

  it("keeps every desktop tab, admin only for admins", () => {
    const ids = (t) => t.map((x) => x.id);
    expect(ids(desktopTabs({ isLocked: unlocked, isAdmin: false })))
      .toEqual(["prices", "manual", "signals", "trader", "chat", "guide"]);
    expect(ids(desktopTabs({ isLocked: unlocked, isAdmin: true }))).toContain("admin");
    expect(desktopTabs({ isLocked: (f) => f === "ai_chat", isAdmin: false }).find((t) => t.id === "chat").label)
      .toBe("🔒 AI Chat");
  });

  it("every desktop page is reachable on phones (tab bar, More, or merged into another page)", () => {
    const phone = new Set([...PHONE_TABS.map((t) => t.id), ...moreItems({ isAdmin: true }).map((i) => i.id)]);
    for (const t of desktopTabs({ isLocked: unlocked, isAdmin: true })) {
      expect(phone.has(t.id) || phone.has(PHONE_PAGE_FOR[t.id])).toBe(true);
    }
  });
});

describe("PhoneTabBar", () => {
  it("shows five tabs, marks the current one and reports taps", () => {
    const onTab = vi.fn();
    render(<PhoneTabBar active="prices" onTab={onTab} isLocked={unlocked} />);
    const tabs = screen.getAllByRole("button");
    expect(tabs.map((b) => b.textContent)).toEqual(["Home", "Signals", "Auto-trade", "Chat", "More"]);
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Chat" }));
    expect(onTab).toHaveBeenCalledWith("chat");
  });

  it("labels locked tabs and still lets them be tapped (paywall)", () => {
    const onTab = vi.fn();
    render(<PhoneTabBar active="prices" onTab={onTab} isLocked={(f) => f === "autotrader"} />);
    fireEvent.click(screen.getByRole("button", { name: "Auto-trade (locked)" }));
    expect(onTab).toHaveBeenCalledWith("trader");
  });
});

describe("PhoneHeader", () => {
  it("shows portfolio value and opens the portfolio", () => {
    const open = vi.fn();
    render(<PhoneHeader portfolioValue={{ total_value: 10660.05 }} feed={feedStatus({ connected: true })} onOpenPortfolio={open} />);
    fireEvent.click(screen.getByRole("button", { name: "Open your portfolio" }));
    expect(screen.getByText("$10,660.05")).toBeInTheDocument();
    expect(open).toHaveBeenCalledOnce();
    expect(screen.getByRole("status", { name: "Live prices connected" })).toBeInTheDocument();
  });

  it("hides the value until it loads and shows offline", () => {
    render(<PhoneHeader portfolioValue={null} feed={feedStatus({ connected: false, marketClosed: false })} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("status", { name: "Live prices offline" })).toHaveClass("is-offline");
  });

  it("market closed is grey, not 'offline'", () => {
    render(<PhoneHeader portfolioValue={null} feed={feedStatus({ connected: false, marketClosed: true })} />);
    expect(screen.getByRole("status", { name: /Market closed/ })).toHaveClass("is-closed");
  });
});

describe("MorePage", () => {
  it("lists pages and signs out", () => {
    const a = auth(); const onOpen = vi.fn();
    render(<MorePage auth={a} onOpen={onOpen} />);
    fireEvent.click(screen.getByText("Trades"));
    expect(onOpen).toHaveBeenCalledWith("trades");
    fireEvent.click(screen.getByText("Guide"));
    expect(onOpen).toHaveBeenCalledWith("guide");
    expect(screen.queryByText("Admin")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(a.logout).toHaveBeenCalledOnce();
    expect(screen.getByText("me@example.com")).toBeInTheDocument();
  });

  it("shows Admin for admins", () => {
    const onOpen = vi.fn();
    render(<MorePage auth={auth({ isAdmin: true })} onOpen={onOpen} />);
    fireEvent.click(screen.getByText("Users, tickers, settings"));
    expect(onOpen).toHaveBeenCalledWith("admin");
  });
});

describe("PhoneShell", () => {
  const base = { portfolioValue: null, feed: feedStatus({ connected: true }), isLocked: unlocked, onOpenPortfolio: vi.fn() };

  it("renders the page, plan chips and tab bar", () => {
    render(<PhoneShell {...base} auth={auth()} tab="prices" onTab={vi.fn()}><p>page body</p></PhoneShell>);
    expect(screen.getByText("page body")).toBeInTheDocument();
    expect(screen.getByText("plan-chip")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back to More" })).toBeNull();
  });

  it("pages from More get a back link and highlight More", () => {
    const onTab = vi.fn();
    render(<PhoneShell {...base} auth={auth()} tab="guide" onTab={onTab}><p>guide</p></PhoneShell>);
    expect(screen.getByRole("button", { name: "More" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Back to More" }));
    expect(onTab).toHaveBeenCalledWith("more");
  });

  it("header value pill is hidden on Home (the live total is on the page) and shown elsewhere", () => {
    const pv = { total_value: 10660.05 };
    const { rerender } = render(<PhoneShell {...base} portfolioValue={pv} auth={auth()} tab="prices" onTab={vi.fn()}>x</PhoneShell>);
    expect(screen.queryByRole("button", { name: "Open your portfolio" })).toBeNull();
    rerender(<PhoneShell {...base} portfolioValue={pv} auth={auth()} tab="signals" onTab={vi.fn()}>x</PhoneShell>);
    expect(screen.getByRole("button", { name: "Open your portfolio" })).toBeInTheDocument();
  });

  it("chat is a tab: fixed-height page with the tab bar still there", () => {
    const { container } = render(<PhoneShell {...base} auth={auth()} tab="chat" onTab={vi.fn()}><p>chat body</p></PhoneShell>);
    expect(container.firstChild).toHaveClass("is-fixed");
    expect(screen.getByText("chat body")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chat" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("button", { name: /AI Chat/ })).toBeNull();      // no header icon any more
  });

  it("shows the idle sign-out warning", () => {
    render(<PhoneShell {...base} auth={auth({ idleWarning: true })} tab="prices" onTab={vi.fn()}>x</PhoneShell>);
    expect(screen.getByRole("alert")).toHaveTextContent("Signing out in 5 min");
  });
});

describe("DesktopShell (unchanged layout)", () => {
  it("keeps header items and the top tabs", () => {
    const onTab = vi.fn(); const a = auth({ isAdmin: true, idleWarning: true });
    render(
      <DesktopShell auth={a} portfolioValue={{ total_value: 10660.05, available_cash: 2335 }} feed={feedStatus({ connected: false, marketClosed: true })}
        tabs={desktopTabs({ isLocked: unlocked, isAdmin: true })} tab="prices" onTab={onTab} onOpenPortfolio={vi.fn()}>
        <p>page</p>
      </DesktopShell>,
    );
    for (const text of ["SignalBoard", "$10660.05", "Cash: $2335", "⚪ Market closed", "⏱ Signing out in 5 min", "me@example.com", "plan-chip"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByText("Manual Trades"));
    expect(onTab).toHaveBeenCalledWith("manual");
    fireEvent.click(screen.getByText("Sign out"));
    expect(a.logout).toHaveBeenCalledOnce();
  });
});
