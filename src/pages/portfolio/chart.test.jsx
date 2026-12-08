import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ calls: [], state: null }));
vi.mock("../../features/portfolio/usePortfolioHistory", () => ({
  usePortfolioHistory: (range) => { h.calls.push(range); return h.state; },
}));

import PortfolioChart from "./PortfolioChart";

const props = { total: 10660, deposits: 10000, historySince: "2025-06-01" };

beforeEach(() => {
  h.calls = [];
  h.state = { loading: false, error: false, points: [
    { date: "2026-11-04", value: 10200, deposits: 10000 },
    { date: "2026-11-20", value: 10400, deposits: 10000 },
  ] };
});

describe("PortfolioChart", () => {
  it("shows the total only (no all-time / range lines); switching range refetches", () => {
    render(<PortfolioChart {...props} />);
    expect(screen.getByText("$10,660.00")).toBeInTheDocument();
    expect(screen.queryByText("All time")).toBeNull();
    expect(screen.queryByText("Past month")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "5Y" }));
    expect(h.calls.at(-1)).toBe("5Y");
    expect(screen.getByRole("button", { name: "5Y" })).toHaveAttribute("aria-pressed", "true");
  });

  it("touching shows that day's value and the change from the start of the range", () => {
    render(<PortfolioChart {...props} today={52.71} todayPct={0.5} />);
    const svg = screen.getByRole("img", { name: "Account value over time" });
    svg.getBoundingClientRect = () => ({ left: 0, width: 360, top: 0, height: 180 });
    fireEvent.pointerDown(svg, { clientX: 180, buttons: 1, pointerType: "touch" });   // middle point
    expect(screen.getByText("$10,400.00")).toBeInTheDocument();
    expect(screen.getByText("+$200.00 (+1.96%)")).toBeInTheDocument();
    expect(screen.getByText("Nov 20, 2026")).toBeInTheDocument();
    fireEvent.pointerDown(svg, { clientX: 1, buttons: 1, pointerType: "touch" });     // first point = no change
    expect(screen.getByText("$10,200.00")).toBeInTheDocument();
    expect(screen.getByText("$0.00 (0.00%)")).toBeInTheDocument();
    fireEvent.pointerUp(svg, { pointerType: "touch" });                               // lift -> back to now
    expect(screen.getByText("$10,660.00")).toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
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
