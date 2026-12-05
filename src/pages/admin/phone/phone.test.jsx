import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({
  pending: null, invites: null, roles: null, at: null, eng: null,
}));
vi.mock("../../../features/admin/usePendingUsers", () => ({ usePendingUsers: () => st.pending }));
vi.mock("../../../features/admin/useInvites", async (orig) => ({ ...(await orig()), useInvites: () => st.invites }));
vi.mock("../../../features/admin/useRoles", async (orig) => ({ ...(await orig()), useRoles: () => st.roles }));
vi.mock("../../../features/admin/useAutoTraderSwitch", () => ({ useAutoTraderSwitch: () => st.at }));
vi.mock("../../../features/admin/useSignalEngine", () => ({ useSignalEngine: () => st.eng }));
vi.mock("../../../hooks/useFeatureFlags", () => ({ useFlag: () => true }));
vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {} }));

import AutoTraderPhone from "./AutoTraderPhone";
import EnginePhone from "./EnginePhone";
import InvitesPhone from "./InvitesPhone";
import PendingUsersPhone from "./PendingUsersPhone";
import RolesPhone from "./RolesPhone";

describe("phone admin sections", () => {
  it("pending: card per user with Approve / Reject; retry action from the banner", () => {
    const approve = vi.fn(), reject = vi.fn(), retryEmail = vi.fn();
    st.pending = { users: [{ id: "u1", name: "Asha", email: "a@x.com", provider: "google", reason: "friend" }], loading: false,
      msg: { type: "warning", text: "✅ Asha approved but email failed to send.", action: { label: "Retry Email", uid: "u1" } },
      setMsg: vi.fn(), approve, reject, retryEmail };
    render(<PendingUsersPhone />);
    expect(screen.getByText("Asha approved but email failed to send.")).toBeInTheDocument();   // emoji stripped
    fireEvent.click(screen.getByRole("button", { name: "Retry Email" }));
    expect(retryEmail).toHaveBeenCalledWith({ label: "Retry Email", uid: "u1" });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(approve).toHaveBeenCalledWith(expect.objectContaining({ id: "u1" }));
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(reject).toHaveBeenCalled();
  });

  it("invites: send clears the form on success; status pill; revoke only when unused", async () => {
    const send = vi.fn(async () => true), revoke = vi.fn();
    st.invites = { invites: [
      { id: "SB-AAAAA", email: "new@x.com", used: false, expires_at: "2999-01-01T00:00:00Z" },
      { id: "SB-BBBBB", email: "old@x.com", used: true, expires_at: "2020-01-01T00:00:00Z" },
    ], sending: false, msg: null, setMsg: vi.fn(), send, revoke };
    render(<InvitesPhone />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "z@x.com" } });
    fireEvent.submit(screen.getByRole("button", { name: "Send invite" }).closest("form"));
    expect(send).toHaveBeenCalledWith("z@x.com", "");
    await screen.findByDisplayValue("");
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Used")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Revoke" })).toHaveLength(1);
  });

  it("roles: filter, Make Pro / Remove Pro, nothing for admins", () => {
    const setRole = vi.fn();
    st.roles = { users: [{ id: "1", email: "a@x.com", role: "admin" }, { id: "2", email: "b@x.com", role: "pro" }, { id: "3", email: "c@x.com" }],
      loading: false, saving: null, msg: null, setMsg: vi.fn(), setRole };
    render(<RolesPhone />);
    expect(screen.getByText(/Pro 1/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Make Pro" }));
    expect(setRole).toHaveBeenCalledWith(expect.objectContaining({ id: "3" }), "pro");
    fireEvent.click(screen.getByRole("button", { name: "Remove Pro" }));
    expect(setRole).toHaveBeenCalledWith(expect.objectContaining({ id: "2" }), "user");
    fireEvent.change(screen.getByLabelText("Find a user"), { target: { value: "c@" } });
    expect(screen.queryByText("b@x.com")).toBeNull();
  });

  it("auto-trader: one button does the opposite of the current state", () => {
    const toggle = vi.fn();
    st.at = { status: { enabled: false, active_users: 3 }, loading: false, acting: false, msg: null, setMsg: vi.fn(), load: vi.fn(), toggle, isEnabled: false };
    render(<AutoTraderPhone />);
    expect(screen.getByText("Off")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Turn on auto-trading" }));
    expect(toggle).toHaveBeenCalledWith(true);
  });

  it("signal engine: state, run disabled while running, result grid", () => {
    st.eng = { job: { status: "running", started_at: "2026-12-05T21:00:00Z" }, result: { total: 24, buy: 7 }, triggering: false, resetting: false,
      resetMsg: null, err: null, setErr: vi.fn(), run: vi.fn(), reset: vi.fn(), isRunning: true, isComplete: false, isFailed: false };
    render(<EnginePhone />);
    expect(screen.getByText("Running")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Running…" })).toBeDisabled();
    const grid = document.querySelector(".sb-adm__grid");
    expect(within(grid).getByText("Total").nextSibling).toHaveTextContent("24");
  });
});
