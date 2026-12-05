import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pricesState = vi.hoisted(() => ({ current: null }));
vi.mock("../../features/quotes/usePrices", () => ({ usePrices: () => pricesState.current }));
vi.mock("../../App", () => ({ useAuthContext: () => ({ isAdmin: false }) }));
const pfState = vi.hoisted(() => ({ current: { overview: null, loading: false, error: false, reload: async () => {} } }));
vi.mock("../../features/portfolio/useOverview", () => ({ useOverview: () => pfState.current }));
vi.mock("../portfolio/PortfolioChart", () => ({ default: ({ total }) => <p>chart {total}</p> }));
vi.mock("../stock/StockPage", () => ({ default: ({ symbol }) => <p>detail for {symbol}</p> }));

import PhoneHome from "./PhoneHome";

const quote = (symbol, type, price, change_pct, name) => ({
  symbol, type, price, change_pct, name, prev_close: price, spark: [price - 1, price],
});
const live = (prices) => ({ prices, status: "live", lastUpdate: new Date(2026, 11, 4, 9, 59), refresh: vi.fn() });

describe("PhoneHome", () => {
  beforeEach(() => {
    pfState.current = { overview: null, loading: false, error: false, reload: vi.fn(async () => {}) };
    pricesState.current = live({
      AAPL: quote("AAPL", "EQUITY", 346.85, -1.17, "Apple Inc."),
      SPY: quote("SPY", "ETF", 739.18, 0.04, "SPDR S&P 500 ETF"),
    });
  });

  it("lists stocks with name, price and change, plus count and breadth", () => {
    render(<PhoneHome watchlist={["AAPL", "SPY"]} onAdd={vi.fn()} />);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("button")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "AAPL, $346.85, -1.17% today" })).toBeInTheDocument();
    expect(screen.getByText("Apple Inc.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 up · 1 down");
    expect(screen.getByRole("status")).toHaveTextContent("Updated");
  });

  it("filters by stocks and ETFs", () => {
    render(<PhoneHome watchlist={["AAPL", "SPY"]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "ETFs" }));
    expect(screen.getByRole("button", { name: "ETFs" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Apple Inc.")).toBeNull();
    expect(screen.getByText("SPY")).toBeInTheDocument();
  });

  it("opens a stock full screen and goes back", () => {
    render(<PhoneHome watchlist={["AAPL", "SPY"]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^AAPL/ }));
    expect(screen.getByRole("dialog", { name: "AAPL" })).toHaveTextContent("detail for AAPL");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("refresh button fetches now", () => {
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Refresh prices" }));
    expect(pricesState.current.refresh).toHaveBeenCalled();
  });

  it("shows loading rows before prices arrive", () => {
    pricesState.current = { prices: {}, status: "loading", lastUpdate: null, refresh: vi.fn() };
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading prices…");
    expect(screen.getByRole("button", { name: "AAPL" })).toBeInTheDocument();
  });

  it("empty watchlist", () => {
    render(<PhoneHome watchlist={[]} onAdd={vi.fn()} />);
    expect(screen.getByText("Your watchlist is empty")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Search to add" }));
    expect(screen.getByRole("dialog", { name: "Search" })).toBeInTheDocument();
  });

  it("search button opens search; closing returns", () => {
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Search stocks, ETFs, crypto/ }));
    expect(screen.getByRole("searchbox", { name: "Search by name or symbol" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Close search" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Edit removes stocks with touch", () => {
    const onRemove = vi.fn();
    render(<PhoneHome watchlist={["AAPL", "SPY"]} onAdd={vi.fn()} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const sheet = screen.getByRole("dialog", { name: "Edit watchlist" });
    fireEvent.click(within(sheet).getByRole("button", { name: "Remove SPY" }));
    expect(onRemove).toHaveBeenCalledWith("SPY");
    fireEvent.click(within(sheet).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog", { name: "Edit watchlist" })).toBeNull();
  });

  it("stocks in the watchlist don't offer + Watch", () => {
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^AAPL/ }));
    expect(screen.queryByRole("button", { name: "+ Watch" })).toBeNull();
  });

  it("first load failed: error with retry", () => {
    pricesState.current = { prices: {}, status: "error", lastUpdate: null, refresh: vi.fn(async () => {}) };
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    expect(screen.getByText("Couldn’t load prices")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(pricesState.current.refresh).toHaveBeenCalled();
  });

  it("later failure keeps the last prices and says so", () => {
    pricesState.current = { ...live({ AAPL: quote("AAPL", "EQUITY", 1, 1) }), status: "error" };
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Couldn’t update prices · showing");
    expect(screen.getByRole("button", { name: /^AAPL, \$1\.00/ })).toBeInTheDocument();
  });

  it("search first, then portfolio (chart, split, your stocks), then watchlist; no Auto-trade row", () => {
    pfState.current = { ...pfState.current, overview: {
      summary: { total_value: 10660.05, total_deposited: 10000, available_cash: 2335 },
      manual: { positions: [{ symbol: "AAPL", shares: 10, avg_buy_price: 300, current_price: 346.85 }] },   // 3468.50
      strategies: { momentum: { allocation: { cash_in_strategy: 4856.55 }, positions: [] } },
    } };
    render(<PhoneHome watchlist={["SPY"]} onAdd={vi.fn()} />);
    const order = [...document.querySelectorAll(".sb-home__search, .sb-hp, .sb-home__title")].map((e) => e.className);
    expect(order).toEqual(["sb-home__search", "sb-hp", "sb-home__title"]);
    expect(screen.getByText("chart 10660.05")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Your stocks/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^AAPL, \$3,468\.50/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /In Auto-trade/ })).toBeNull();
  });

  it("refresh reloads prices and portfolio", async () => {
    render(<PhoneHome watchlist={["AAPL"]} onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Refresh prices" }));
    expect(pfState.current.reload).toHaveBeenCalled();
  });
});
