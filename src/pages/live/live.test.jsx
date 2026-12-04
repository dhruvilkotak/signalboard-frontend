// Desktop Live Prices smoke test: renders the page and every inner tab, so a
// refactor that breaks desktop (like the NewsTab styles going missing) fails here.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../App", () => ({ useAuthContext: () => ({ isAdmin: false }) }));
vi.mock("../../features/quotes/usePrices", () => ({
  usePrices: () => ({
    prices: {
      AAPL: { symbol: "AAPL", type: "EQUITY", price: 346.85, change_pct: -1.17, change_amt: -4.1, volume: 33e6,
              open: 350, high: 351, low: 344, prev_close: 350.95, tv_exchange: "NASDAQ" },
    },
    status: "live", lastUpdate: new Date(), refresh: vi.fn(),
  }),
}));
vi.mock("../../features/news/useNews", async (orig) => ({
  ...(await orig()),
  useNews: () => ({ articles: [{ id: 1, source: "Reuters", headline: "Apple news", url: "https://x", created_at: null }], loading: false, error: null }),
}));
vi.mock("../../components/SignalTab", () => ({ default: () => <p>signal tab</p> }));
vi.mock("../../components/PortfolioTab", () => ({ default: () => <p>portfolio tab</p> }));
vi.mock("../../components/SearchBar", () => ({ default: () => <input aria-label="search" /> }));

import LiveDashboard from "../LiveDashboard";

describe("LiveDashboard (desktop)", () => {
  it("renders the watchlist and every inner tab without crashing", () => {
    render(<LiveDashboard watchlist={["AAPL"]} onAdd={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getAllByText("AAPL").length).toBeGreaterThan(0);
    for (const tab of ["Technical", "AI Signal", "News", "Portfolio", "Financials", "Chart"]) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(tab) }));
    }
    expect(screen.getByText("Apple news")).toBeInTheDocument();
    expect(screen.getByText("signal tab")).toBeInTheDocument();
    expect(screen.getByText("MARKET CAP")).toBeInTheDocument();
  });
});
