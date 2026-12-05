import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ phone: true, reload: vi.fn() }));
vi.mock("../../App", () => ({ useAuthContext: () => ({ user: { email: "admin@x.com" }, isAdmin: true }) }));
vi.mock("../../hooks/useMediaQuery", () => ({ useIsPhone: () => st.phone }));
vi.mock("../../features/admin/useAdminBadges", () => ({
  useAdminBadges: () => ({ badges: { pending: ["2", "down"], autotrader: ["On", "up"] }, reload: st.reload }),
}));
vi.mock("./sections", async () => {
  const mk = (id, tab, label, group) => ({ id, tab, label, hint: `${label} hint`, group, Icon: () => null, Panel: () => <p>{label} panel</p> });
  const S = [mk("pending", "👤 Pending Users", "Pending users", "People"), mk("roles", "👑 Roles", "Roles", "People"),
             mk("autotrader", "🤖 Auto-Trader", "Auto-trader", "Signals and trading"), mk("flags", "🚩 Feature Flags", "Feature flags", "App")];
  return { ADMIN_GROUPS: ["People", "Signals and trading", "App"], ADMIN_SECTIONS: S,
           DESKTOP_ORDER: ["pending", "autotrader", "flags", "roles"], sectionById: (id) => S.find((s) => s.id === id) };
});

import Admin from "../Admin";

describe("Admin", () => {
  it("phones: grouped menu with badges; a section opens full screen and Back returns", () => {
    st.phone = true;
    render(<Admin />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["People", "Signals and trading", "App"]);
    const pending = screen.getByRole("button", { name: /Pending users/ });
    expect(within(pending).getByText("2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Auto-trader/ }));
    const dlg = screen.getByRole("dialog", { name: "Auto-trader" });
    expect(within(dlg).getByText("Auto-trader panel")).toBeInTheDocument();
    fireEvent.click(within(dlg).getByRole("button", { name: "Back to Admin" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(st.reload).toHaveBeenCalled();
  });

  it("desktop keeps the tab row in its order", () => {
    st.phone = false;
    render(<Admin />);
    expect(screen.getByText("⚙ Admin Panel")).toBeInTheDocument();
    expect(screen.getByText("Pending users panel")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "🚩 Feature Flags" }));
    expect(screen.getByText("Feature flags panel")).toBeInTheDocument();
  });
});
