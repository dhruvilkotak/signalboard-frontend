// The AI-cost rules. These must never change by accident: a new AI analysis
// only runs after the user confirms (except re-opening an already-paid one).
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  peekOnDemandSignal: vi.fn(),
  getOnDemandSignal: vi.fn(),
  forceRegenerateSignal: vi.fn(),
}));
vi.mock("../../lib/api", () => ({ ...api, PAYWALL_EVENT: "paywall" }));

import { cacheStatus, fmtFilingDate, predictionPoints, resetLabel } from "./signalInfo";
import { useOnDemandSignal } from "./useOnDemandSignal";

const SIGNAL = { signal: "BUY", confidence: "HIGH" };

beforeEach(() => {
  vi.clearAllMocks();
  api.getOnDemandSignal.mockResolvedValue(SIGNAL);
});

describe("useOnDemandSignal — cost rules", () => {
  it("does nothing until active", async () => {
    renderHook(() => useOnDemandSignal("AAPL", { active: false }));
    await new Promise((r) => setTimeout(r, 10));
    expect(api.peekOnDemandSignal).not.toHaveBeenCalled();
    expect(api.getOnDemandSignal).not.toHaveBeenCalled();
  });

  it("already-paid signal ('free') opens by itself", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "free" });
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.signal).toEqual(SIGNAL));
    expect(api.getOnDemandSignal).toHaveBeenCalledTimes(1);
  });

  it.each(["uses_one", "unlimited"])("'%s' waits for confirm — no AI call", async (status) => {
    api.peekOnDemandSignal.mockResolvedValue({ status, quota: { left: 3, limit: 5 } });
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.gate?.status).toBe(status));
    expect(api.getOnDemandSignal).not.toHaveBeenCalled();
    await act(() => result.current.confirm());
    expect(api.getOnDemandSignal).toHaveBeenCalledTimes(1);
    expect(result.current.signal).toEqual(SIGNAL);
  });

  it("peek failure asks first (never generates silently)", async () => {
    api.peekOnDemandSignal.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.gate?.status).toBe("uses_one"));
    expect(api.getOnDemandSignal).not.toHaveBeenCalled();
  });

  it("blocked shows none-left", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "blocked", code: "PAYWALL", quota: { limit: 5 } });
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.gate?.status).toBe("blocked"));
    expect(api.getOnDemandSignal).not.toHaveBeenCalled();
  });

  it("a paywall answer while loading turns into none-left", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "uses_one" });
    api.getOnDemandSignal.mockRejectedValue(Object.assign(new Error("x"), { code: "WEEKLY_LIMIT", detail: { ondemand: { limit: 5 } } }));
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.gate?.status).toBe("uses_one"));
    await act(() => result.current.confirm());
    expect(result.current.gate).toEqual({ status: "blocked", code: "WEEKLY_LIMIT", quota: { limit: 5 } });
  });

  it("errors can be retried with a fresh check, not a generate", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "free" });
    api.getOnDemandSignal.mockRejectedValueOnce(new Error("boom"));
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.error).toBe("boom"));
    api.peekOnDemandSignal.mockResolvedValue({ status: "uses_one" });
    act(() => result.current.recheck());
    await waitFor(() => expect(result.current.gate?.status).toBe("uses_one"));
    expect(api.peekOnDemandSignal).toHaveBeenCalledTimes(2);
    expect(api.getOnDemandSignal).toHaveBeenCalledTimes(1);
  });

  it("checks once per symbol while mounted", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "uses_one" });
    const { rerender } = renderHook(({ a }) => useOnDemandSignal("AAPL", { active: a }), { initialProps: { a: true } });
    await waitFor(() => expect(api.peekOnDemandSignal).toHaveBeenCalledTimes(1));
    rerender({ a: false }); rerender({ a: true });
    expect(api.peekOnDemandSignal).toHaveBeenCalledTimes(1);
  });

  it("admin force regenerate", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "free" });
    api.forceRegenerateSignal.mockResolvedValue({ signal: "SELL", confidence: "LOW" });
    const { result } = renderHook(() => useOnDemandSignal("AAPL"));
    await waitFor(() => expect(result.current.signal).toEqual(SIGNAL));
    await act(() => result.current.forceRegenerate());
    expect(result.current.signal.signal).toBe("SELL");
    expect(result.current.forceMsg.type).toBe("ok");
  });
});

describe("signalInfo", () => {
  it("cacheStatus", () => {
    const now = Date.parse("2026-12-04T23:00:00Z");   // 6 PM ET: not market hours
    const c = cacheStatus({ generated_at: "2026-12-04T20:30:00Z", expires_at: "2026-12-05T04:59:00Z", session: "post_market" }, now);
    expect(c).toMatchObject({ ageStr: "2h 30m ago", leftStr: "5h", expired: false, isStale: false, sessionLabel: "Post-Market" });
    expect(cacheStatus({ generated_at: "2026-12-04T15:00:00Z", expires_at: "2026-12-04T22:00:00Z" }, now).expired).toBe(true);
    expect(cacheStatus({}, now)).toBeNull();
  });

  it("stale only during market hours", () => {
    const now = Date.parse("2026-12-04T18:00:00Z");   // 1 PM ET
    expect(cacheStatus({ generated_at: "2026-12-04T14:00:00Z", expires_at: "2026-12-05T04:59:00Z" }, now).isStale).toBe(true);
  });

  it("resetLabel and predictionPoints", () => {
    const now = Date.parse("2026-12-04T12:00:00Z");
    expect(resetLabel({ resets_at: "2026-12-07T12:00:00Z" }, now)).toMatch(/\(3 days\)$/);
    expect(resetLabel({}, now)).toBeNull();
    expect(fmtFilingDate("2026-11-20")).toBe("Nov 20, 2026");   // not Nov 19 in US time zones
    expect(predictionPoints(100, { week1: 101, month3: 110 }).map((p) => p.label)).toEqual(["Now", "1W", "3M"]);
  });
});
