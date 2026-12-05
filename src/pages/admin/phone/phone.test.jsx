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

const st2 = vi.hoisted(() => ({ tickers: null, flags: null, coupons: null, terms: null, announce: null }));
vi.mock("../../../features/admin/useSignalTickers", async (orig) => ({ ...(await orig()), useSignalTickers: () => st2.tickers }));
vi.mock("../../../features/admin/useFeatureFlagsAdmin", async (orig) => ({ ...(await orig()), useFeatureFlagsAdmin: () => st2.flags }));
vi.mock("../../../features/admin/useCoupons", async (orig) => ({ ...(await orig()), useCoupons: () => st2.coupons }));
vi.mock("../../../features/admin/useTermsPublish", () => ({ useTermsPublish: () => st2.terms }));
vi.mock("../../../features/admin/useAnnounce", async (orig) => ({ ...(await orig()), useAnnounce: () => st2.announce }));
vi.mock("../../../components/TermsModal", () => ({ TERMS_VERSION: "v2.0", TERMS_EFFECTIVE: "Dec 1, 2026" }));
vi.mock("../../../App", () => ({ useAuthContext: () => ({ user: { uid: "me" } }) }));

import AnnouncePhone from "./AnnouncePhone";
import CouponsPhone from "./CouponsPhone";
import FlagsPhone from "./FlagsPhone";
import LinksPhone from "./LinksPhone";
import TermsPhone from "./TermsPhone";
import TickersPhone from "./TickersPhone";

describe("phone admin sections (part 2)", () => {
  it("tickers: add clears on success, remove per chip", async () => {
    const add = vi.fn(async () => true), remove = vi.fn();
    st2.tickers = { tickers: ["SPY", "NVDA"], adding: false, msg: null, setMsg: vi.fn(), add, remove };
    render(<TickersPhone />);
    fireEvent.change(screen.getByLabelText("Ticker to add"), { target: { value: "tsla" } });
    fireEvent.submit(screen.getByLabelText("Ticker to add").closest("form"));
    expect(add).toHaveBeenCalledWith("TSLA");
    fireEvent.click(screen.getByRole("button", { name: "Remove NVDA" }));
    expect(remove).toHaveBeenCalledWith("NVDA");
    expect(screen.getByText("Tickers (2/50)")).toBeInTheDocument();
  });

  it("flags: mode picker, allowlist box only for allowlist, Save only when changed", () => {
    const setDraft = vi.fn(), save = vi.fn();
    st2.flags = { flags: { paywall: { mode: "off", uids: [] }, trial: { mode: "allowlist", uids: ["a"] } }, modes: ["off", "allowlist", "on"],
      draft: (n) => (n === "trial" ? { mode: "allowlist", uidsText: "a" } : { mode: "on", uidsText: "" }),
      setDraft, isDirty: (n) => n === "paywall", saving: null, msg: null, setMsg: vi.fn(), save, addMe: vi.fn() };
    render(<FlagsPhone />);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);              // only the allowlist flag
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "trial mode" })).getByRole("radio", { name: "On" }));
    expect(setDraft).toHaveBeenCalledWith("trial", { mode: "on" });
    fireEvent.click(screen.getByRole("button", { name: "Save On" }));
    expect(save).toHaveBeenCalledWith("paywall");
  });

  it("coupons: create sends the form; copy and deactivate", async () => {
    const create = vi.fn(async () => true), copy = vi.fn(), deactivate = vi.fn();
    st2.coupons = { coupons: [{ code: "SBC-1", duration_days: 30, redeemed_count: 0, max_redemptions: 1, status: "active" }],
      saving: false, msg: null, setMsg: vi.fn(), create, copy, deactivate };
    render(<CouponsPhone />);
    fireEvent.change(screen.getByLabelText("Note (who it’s for)"), { target: { value: "Mom" } });
    fireEvent.submit(screen.getByRole("button", { name: "Create code" }).closest("form"));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ note: "Mom", duration_days: 30 }));
    fireEvent.click(screen.getByRole("button", { name: "Copy SBC-1" }));
    expect(copy).toHaveBeenCalledWith("SBC-1");
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    expect(deactivate).toHaveBeenCalledWith("SBC-1");
  });

  it("terms: publish box only when this build is newer", () => {
    const publish = vi.fn(async () => true);
    st2.terms = { gateOn: true, current: { summary_of_changes: "Old" }, published: "v1.0", bundleIsNewer: true, saving: false, msg: null, setMsg: vi.fn(), publish };
    const { rerender } = render(<TermsPhone />);
    fireEvent.change(screen.getByLabelText("Summary of changes"), { target: { value: "New refund terms" } });
    fireEvent.click(screen.getByRole("button", { name: "Publish v2.0" }));
    expect(publish).toHaveBeenCalledWith("New refund terms");
    st2.terms = { ...st2.terms, bundleIsNewer: false };
    rerender(<TermsPhone />);
    expect(screen.queryByRole("button", { name: /Publish/ })).toBeNull();
  });

  it("announce: send asks twice (armed state), recipients toggle", () => {
    const doSend = vi.fn(), toggle = vi.fn();
    const base = { subject: "S", setSubject: vi.fn(), body: "B", setBody: vi.fn(), emailOk: true, people: [{ uid: "1", name: "A", email: "a@x" }],
      selected: new Set(["1"]), toggle, all: true, toggleAll: vi.fn(), preview: null, busy: null, armed: false, setArmed: vi.fn(),
      msg: null, setMsg: vi.fn(), result: null, doPreview: vi.fn(), doTest: vi.fn(), doSend };
    st2.announce = base;
    const { rerender } = render(<AnnouncePhone />);
    fireEvent.click(screen.getByRole("button", { name: "Send to 1 user" }));
    expect(doSend).toHaveBeenCalled();
    st2.announce = { ...base, armed: true };
    rerender(<AnnouncePhone />);
    expect(screen.getByRole("button", { name: "Tap again to send to 1" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /a@x/ }));
    expect(toggle).toHaveBeenCalledWith("1");
  });

  it("links: every console opens in a new tab", () => {
    render(<LinksPhone />);
    const links = screen.getAllByRole("link");
    expect(links.length).toBeGreaterThan(5);
    expect(links[0]).toHaveAttribute("target", "_blank");
  });
});
