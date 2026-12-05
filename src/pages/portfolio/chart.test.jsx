import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ calls: [], state: null }));
vi.mock("../../features/portfolio/usePortfolioHistory", () => ({
  usePortfolioHistory: (range) => { h.calls.push(range); return h.state; },
}));

import PortfolioChart from "./PortfolioChart";

const props = { total: 10660, deposits: 10000, allTime: 660, allTimePct: 6.6, historySince: "2025-06-01" };

beforeEach(() => {
  h.calls = [];
  h.state = { loading: false, error: false, points: [
    { date: "2026-11-04", value: 10200, deposits: 10000 },
    { date: "2026-11-20", value: 10400, deposits: 10000 },
  ] };
});

describe("PortfolioChart", () => {
  it("shows total, all-time and the range change; switching range refetches", () => {
    render(<PortfolioChart {...props} />);
    expect(screen.getByText("$10,660.00")).toBeInTheDocument();
    expect(screen.getByText("+$660.00 (+6.60%)")).toBeInTheDocument();
    expect(screen.getByText("+$460.00 (+4.51%)")).toBeInTheDocument();   // 10200 -> 10660
    expect(screen.getByText("Past month")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "5Y" }));
    expect(h.calls.at(-1)).toBe("5Y");
    expect(screen.getByRole("button", { name: "5Y" })).toHaveAttribute("aria-pressed", "true");
  });

  it("dragging shows that day's value and profit vs. deposits", () => {
    render(<PortfolioChart {...props} />);
    const svg = screen.getByRole("img", { name: "Account value over time" });
    svg.getBoundingClientRect = () => ({ left: 0, width: 360, top: 0, height: 180 });
    fireEvent.pointerDown(svg, { clientX: 1, buttons: 1, pointerType: "touch" });
    expect(screen.getByText("$10,200.00")).toBeInTheDocument();
    expect(screen.getByText("+$200.00 (+2.00%)")).toBeInTheDocument();
    expect(screen.getByText(/Nov 4, 2026 · vs. deposits/)).toBeInTheDocument();
    fireEvent.pointerUp(svg, { pointerType: "touch" });
    expect(screen.getByText("$10,660.00")).toBeInTheDocument();
  });

  it("no history yet: says when it starts, hides 1Y/5Y", () => {
    h.state = { loading: false, error: false, points: [] };
    render(<PortfolioChart {...props} historySince={undefined} />);
    expect(screen.getByText("Your daily chart starts after today’s market close.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "1Y" })).toBeNull();
    expect(screen.queryByRole("button", { name: "5Y" })).toBeNull();
    expect(screen.getByRole("img", { name: "Account value over time" })).toBeInTheDocument();   // live dot
  });

  it("history error still shows today", () => {
    h.state = { loading: false, error: true, points: [] };
    render(<PortfolioChart {...props} />);
    expect(screen.getByText("Couldn’t load history; showing today only.")).toBeInTheDocument();
  });
});

describe("PortfolioChart today line", () => {
  it("shows Today when given", () => {
    render(<PortfolioChart {...props} today={-82.47} todayPct={-0.77} />);
    expect(screen.getByText("-$82.47 (-0.77%)")).toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
  });
});
