import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Plan chips read live access data; stub them so shell tests stay focused.
vi.mock("./PlanChips", () => ({ default: () => <span>plan-chip</span> }));

import DesktopShell from "./DesktopShell";
import MorePage from "./MorePage";
import PhoneHeader from "./PhoneHeader";
import PhoneShell from "./PhoneShell";
import PhoneTabBar from "./PhoneTabBar";
import { PHONE_TABS, desktopTabs, isMoreChild, moreItems, phoneTabFor } from "./nav";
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

  it("every desktop page is reachable on phones (tab bar, header chat or More)", () => {
    const phone = new Set([...PHONE_TABS.map((t) => t.id), "chat", ...moreItems({ isAdmin: true }).map((i) => i.id)]);
    for (const t of desktopTabs({ isLocked: unlocked, isAdmin: true })) expect(phone.has(t.id)).toBe(true);
  });
});

describe("PhoneTabBar", () => {
  it("shows five tabs, marks the current one and reports taps", () => {
    const onTab = vi.fn();
    render(<PhoneTabBar active="prices" onTab={onTab} isLocked={unlocked} />);
    const tabs = screen.getAllByRole("button");
    expect(tabs.map((b) => b.textContent)).toEqual(["Home", "Portfolio", "Signals", "Auto-trade", "More"]);
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Portfolio" }));
    expect(onTab).toHaveBeenCalledWith("manual");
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
    fireEvent.click(screen.getByText("Guide"));
    expect(onOpen).toHaveBeenCalledWith("guide");
    expect(screen.queryByText("Manual trades")).toBeNull();  // it's a tab now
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

  it("header chat icon opens chat; locked shows a lock and still asks (paywall)", () => {
    const onTab = vi.fn();
    const { rerender } = render(<PhoneShell {...base} auth={auth()} tab="prices" onTab={onTab}>x</PhoneShell>);
    fireEvent.click(screen.getByRole("button", { name: "AI Chat" }));
    expect(onTab).toHaveBeenCalledWith("chat");
    rerender(<PhoneShell {...base} isLocked={(f) => f === "ai_chat"} auth={auth()} tab="prices" onTab={onTab}>x</PhoneShell>);
    expect(screen.getByRole("button", { name: "AI Chat (locked)" })).toBeInTheDocument();
  });

  it("chat opens full screen without the tab bar and closes back to the last page", () => {
    const onTab = vi.fn();
    const { rerender } = render(<PhoneShell {...base} auth={auth()} tab="signals" onTab={onTab}>signals</PhoneShell>);
    rerender(<PhoneShell {...base} auth={auth()} tab="chat" onTab={onTab}><p>chat body</p></PhoneShell>);
    expect(screen.getByRole("dialog", { name: "AI Chat" })).toHaveTextContent("chat body");
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close chat" }));
    expect(onTab).toHaveBeenCalledWith("signals");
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
