import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./usePolling";

let visibility = "visible";
const setVisibility = (v) => { visibility = v; document.dispatchEvent(new Event("visibilitychange")); };

beforeEach(() => {
  vi.useFakeTimers();
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
});
afterEach(() => vi.useRealTimers());

describe("usePolling", () => {
  it("runs now, then on every interval", () => {
    const fn = vi.fn();
    renderHook(() => usePolling(fn, 1000));
    expect(fn).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3000);
    expect(fn).toHaveBeenCalledTimes(4);
  });

  it("skips runs while the app is in the background", () => {
    const fn = vi.fn();
    renderHook(() => usePolling(fn, 1000));
    setVisibility("hidden");
    vi.advanceTimersByTime(5000);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("on return: runs at once if stale, not if fresh", () => {
    const fn = vi.fn();
    renderHook(() => usePolling(fn, 1000));
    setVisibility("hidden");
    vi.advanceTimersByTime(300);
    setVisibility("visible");
    expect(fn).toHaveBeenCalledTimes(1);          // only 300 ms old
    setVisibility("hidden");
    vi.advanceTimersByTime(2000);
    setVisibility("visible");
    expect(fn).toHaveBeenCalledTimes(2);          // stale -> refreshed now
  });

  it("disabled does nothing; a new key restarts", () => {
    const fn = vi.fn();
    renderHook(() => usePolling(fn, 1000, { enabled: false }));
    vi.advanceTimersByTime(3000);
    expect(fn).not.toHaveBeenCalled();

    const g = vi.fn();
    const { rerender } = renderHook(({ k }) => usePolling(g, 1000, { key: k }), { initialProps: { k: "A" } });
    rerender({ k: "A,B" });
    expect(g).toHaveBeenCalledTimes(2);
  });

  it("stops on unmount", () => {
    const fn = vi.fn();
    const { unmount } = renderHook(() => usePolling(fn, 1000));
    unmount();
    vi.advanceTimersByTime(5000);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
