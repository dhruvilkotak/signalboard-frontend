import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SearchScreen from "../../pages/home/SearchScreen";
import StockScreen from "../../pages/home/StockScreen";
import { typeLabel, useSymbolSearch } from "./useSymbolSearch";

vi.mock("../../App", () => ({ useAuthContext: () => ({ isAdmin: false }) }));
vi.mock("../../pages/live/StockDetail", () => ({ default: ({ symbol }) => <p>detail {symbol}</p> }));

const ok = (data) => ({ ok: true, json: async () => data });
const results = [
  { symbol: "AAPL", name: "Apple Inc.", type: "EQUITY", exchange: "NASDAQ", price: 346.85, change_pct: -1.17 },
  { symbol: "AAPU", name: "Direxion AAPL Bull 2X", type: "ETF", exchange: "NASDAQ", price: 30, change_pct: 2 },
];

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("useSymbolSearch", () => {
  it("debounces and ignores answers to older queries", async () => {
    vi.useFakeTimers();
    let resolveOld;
    const fetchMock = vi.fn((url) =>
      url.includes("q=AP&") || url.endsWith("q=AP")
        ? new Promise((r) => { resolveOld = () => r(ok([{ symbol: "OLD" }])); })
        : Promise.resolve(ok(results)));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useSymbolSearch());

    act(() => result.current.setQuery("AP"));
    await act(async () => { vi.advanceTimersByTime(250); });
    act(() => result.current.setQuery("AAPL"));
    await act(async () => { vi.advanceTimersByTime(250); });
    await act(async () => { resolveOld(); });

    expect(result.current.results.map((r) => r.symbol)).toEqual(["AAPL", "AAPU"]);
    expect(result.current.loading).toBe(false);
  });

  it("empty query clears results without calling the API", () => {
    vi.stubGlobal("fetch", vi.fn());
    const { result } = renderHook(() => useSymbolSearch());
    act(() => result.current.setQuery("   "));
    expect(result.current.results).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("labels types", () => {
    expect(typeLabel("ETF")).toBe("ETF");
    expect(typeLabel("CRYPTOCURRENCY")).toBe("Crypto");
    expect(typeLabel("EQUITY")).toBe("Stock");
  });
});

describe("SearchScreen", () => {
  const setup = (watchlist = ["AAPL"]) => {
    vi.stubGlobal("fetch", vi.fn(async () => ok(results)));
    const props = { watchlist, onAdd: vi.fn(), onOpen: vi.fn(), onClose: vi.fn() };
    render(<SearchScreen {...props} />);
    return props;
  };
  const type = async (q) => {
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: q } });
    await screen.findByText("Direxion AAPL Bull 2X");
  };

  it("shows results with type, add and already-added", async () => {
    const p = setup();
    await type("aap");
    expect(screen.getByLabelText("AAPL is in your watchlist")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add AAPU to watchlist" }));
    expect(p.onAdd).toHaveBeenCalledWith("AAPU");
    expect(screen.getByText("ETF")).toBeInTheDocument();
  });

  it("tapping a result opens it", async () => {
    const p = setup();
    await type("aap");
    fireEvent.click(screen.getByText("Apple Inc."));
    expect(p.onOpen).toHaveBeenCalledWith("AAPL");
  });

  it("at the limit, adding is disabled and explained", async () => {
    setup(Array.from({ length: 50 }, (_, i) => `S${i}`));
    expect(screen.getByText(/Watchlist full \(50\/50\)/)).toBeInTheDocument();
    await type("aap");
    expect(screen.getByRole("button", { name: "Add AAPL to watchlist" })).toBeDisabled();
  });

  it("no results", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok([])));
    render(<SearchScreen watchlist={[]} onAdd={vi.fn()} onOpen={vi.fn()} onClose={vi.fn()} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzz" } });
    expect(await screen.findByText("No results for “zzzz”")).toBeInTheDocument();
  });
});

describe("StockScreen", () => {
  it("offers + Watch for a stock you don't follow", () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok({})));
    const onAdd = vi.fn();
    render(<StockScreen symbol="AAPU" inWatchlist={false} canAdd onAdd={onAdd} onClose={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "AAPU" });
    fireEvent.click(within(dialog).getByRole("button", { name: "+ Watch" }));
    expect(onAdd).toHaveBeenCalledWith("AAPU");
    expect(fetch).toHaveBeenCalled(); // fetched its own quote
  });
});
