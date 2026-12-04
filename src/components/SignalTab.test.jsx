// Desktop SignalTab after moving its logic into useOnDemandSignal.
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ peekOnDemandSignal: vi.fn(), getOnDemandSignal: vi.fn(), forceRegenerateSignal: vi.fn() }));
vi.mock("../lib/api", () => ({ ...api, PAYWALL_EVENT: "sb:paywall" }));
vi.mock("./signal/PredictionChart", () => ({ default: () => null }));

import SignalTab from "./SignalTab";

beforeEach(() => vi.clearAllMocks());

describe("SignalTab (desktop)", () => {
  it("hidden tab does nothing", () => {
    const { container } = render(<SignalTab symbol="AAPL" active={false} />);
    expect(container).toBeEmptyDOMElement();
    expect(api.peekOnDemandSignal).not.toHaveBeenCalled();
  });

  it("asks before spending, then shows the result", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "uses_one", quota: { left: 3, limit: 5 } });
    api.getOnDemandSignal.mockResolvedValue({ signal: "BUY", confidence: "HIGH", risk: "LOW", summary: "ok", timeframe: "1M" });
    render(<SignalTab symbol="AAPL" currentPrice={100} />);
    fireEvent.click(await screen.findByText("Generate · uses 1"));
    expect(await screen.findByText("BUY")).toBeInTheDocument();
    expect(api.getOnDemandSignal).toHaveBeenCalledTimes(1);
  });

  it("none left", async () => {
    api.peekOnDemandSignal.mockResolvedValue({ status: "blocked", code: "PAYWALL", quota: { limit: 5 } });
    render(<SignalTab symbol="AAPL" />);
    expect(await screen.findByText("No free signals left")).toBeInTheDocument();
    expect(api.getOnDemandSignal).not.toHaveBeenCalled();
  });
});
