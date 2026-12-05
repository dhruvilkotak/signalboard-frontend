import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getPortfolioOverview: vi.fn(), manualBuy: vi.fn(), manualSell: vi.fn(), getMarketStatus: vi.fn() }));
vi.mock("../../../lib/api", () => api);

import { buyEstimate, sellEstimate, tradeErrorMessage } from "../../../features/portfolio/trade";
import { useManualTrading } from "../../../features/portfolio/useManualTrading";
import PortfolioTab from "../../../components/PortfolioTab";
import PositionScreen from "./PositionScreen";

const OPEN = { session: "market", label: "Market open", trading_allowed: true, server_time_et: "10:02 AM ET" };
const CLOSED = { session: "closed", label: "Closed", trading_allowed: false, countdown: "14h 2m", is_weekend: false, server_time_et: "6:30 PM ET" };
const overview = (over = {}) => ({
  summary: { agreement_accepted: true, available_cash: 2335, total_value: 10660, ...over.summary },
  manual: { positions: over.positions ?? [{ symbol: "ORCL", shares: 10, avg_buy_price: 100, current_price: 107 }] },
});

beforeEach(() => {
  vi.clearAllMocks();
  api.getPortfolioOverview.mockResolvedValue(overview());
  api.getMarketStatus.mockResolvedValue(OPEN);
});

describe("trade math", () => {
  it("buy by dollars or shares, never over buying power", () => {
    expect(buyEstimate({ mode: "usd", value: "100", price: 50, cash: 500 })).toMatchObject({ shares: 2, cost: 100, valid: true });
    expect(buyEstimate({ mode: "shares", value: "3", price: 50, cash: 500 })).toMatchObject({ cost: 150, valid: true });
    expect(buyEstimate({ mode: "usd", value: "600", price: 50, cash: 500 })).toMatchObject({ overBudget: true, over: 100, valid: false });
    expect(buyEstimate({ mode: "usd", value: "", price: 50, cash: 500 }).valid).toBe(false);
  });

  it("sell all or part, never more than you own", () => {
    expect(sellEstimate({ mode: "all", value: "", held: 10, avgBuy: 100, price: 110 })).toMatchObject({ shares: 10, proceeds: 1100, pnl: 100, valid: true });
    expect(sellEstimate({ mode: "partial", value: "11", held: 10, avgBuy: 100, price: 110 })).toMatchObject({ tooMany: true, valid: false });
    expect(sellEstimate({ mode: "partial", value: "2.5", held: 10, avgBuy: 100, price: 90 })).toMatchObject({ pnl: -25, valid: true });
  });

  it("error wording", () => {
    expect(tradeErrorMessage({ detail: { code: "MARKET_CLOSED", message: "opens 9:30" } }, "buy")).toBe("Market closed — opens 9:30");
    expect(tradeErrorMessage({}, "sell")).toBe("Sell failed");
  });
});

describe("useManualTrading", () => {
  it("finds your position and reloads after a trade", async () => {
    api.manualBuy.mockResolvedValue({ status: "executed" });
    const { result } = renderHook(() => useManualTrading("orcl", 110));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.position.shares).toBe(10);
    expect(result.current.pnl).toBe(100);
    await act(() => result.current.buy({ amountUsd: 50 }));
    expect(api.manualBuy).toHaveBeenCalledWith("orcl", { amountUsd: 50 });
    expect(api.getPortfolioOverview).toHaveBeenCalledTimes(2);
    expect(result.current.result).toEqual({ type: "ok", msg: "BUY executed — position opened" });
  });

  it("market closed and rejected trades show the reason", async () => {
    api.manualSell.mockRejectedValueOnce({ detail: { code: "MARKET_CLOSED", message: "try at 7:30 AM" } });
    api.manualBuy.mockResolvedValueOnce({ status: "rejected", reason: "Not enough cash" });
    const { result } = renderHook(() => useManualTrading("ORCL"));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    await act(() => result.current.sell(null));
    expect(result.current.result.msg).toBe("Market closed — try at 7:30 AM");
    await act(() => result.current.buy({ shares: 1 }));
    expect(result.current.result.msg).toBe("Not enough cash");
  });
});

describe("PositionScreen (phone)", () => {
  it("shows the position, buying power and market status", async () => {
    render(<PositionScreen symbol="ORCL" currentPrice={110} />);
    expect(await screen.findByText("$1,100.00")).toBeInTheDocument();          // market value
    expect(screen.getByText("+$100.00 (+10.00%)")).toBeInTheDocument();
    expect(screen.getByText("$2,335.00")).toBeInTheDocument();
    expect(await screen.findByText("Market open")).toBeInTheDocument();
  });

  it("buy sheet: quick amount, estimate, confirm", async () => {
    api.manualBuy.mockResolvedValue({ status: "executed" });
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    fireEvent.click(await screen.findByRole("button", { name: "Buy" }));
    const sheet = screen.getByRole("dialog", { name: "Buy ORCL" });
    fireEvent.click(within(sheet).getByRole("button", { name: "$250" }));
    expect(within(sheet).getByText("2.500000")).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: "Confirm buy" }));
    await waitFor(() => expect(api.manualBuy).toHaveBeenCalledWith("ORCL", { amountUsd: 250 }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByText("BUY executed — position opened")).toBeInTheDocument();
  });

  it("buy sheet blocks spending more than you have", async () => {
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    fireEvent.click(await screen.findByRole("button", { name: "Buy" }));
    const sheet = screen.getByRole("dialog", { name: "Buy ORCL" });
    fireEvent.change(within(sheet).getByLabelText("Amount in dollars"), { target: { value: "5000" } });
    expect(within(sheet).getByRole("alert")).toHaveTextContent("more than your buying power");
    expect(within(sheet).getByRole("button", { name: "Confirm buy" })).toBeDisabled();
  });

  it("sell sheet: partial, can't oversell", async () => {
    api.manualSell.mockResolvedValue({ status: "executed" });
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    fireEvent.click(await screen.findByRole("button", { name: "Sell" }));
    const sheet = screen.getByRole("dialog", { name: "Sell ORCL" });
    fireEvent.click(within(sheet).getByRole("radio", { name: "Some shares" }));
    fireEvent.change(within(sheet).getByLabelText("Shares to sell"), { target: { value: "20" } });
    expect(within(sheet).getByRole("button", { name: "Confirm sell" })).toBeDisabled();
    fireEvent.change(within(sheet).getByLabelText("Shares to sell"), { target: { value: "4" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Confirm sell" }));
    await waitFor(() => expect(api.manualSell).toHaveBeenCalledWith("ORCL", 4));
  });

  it("no position: Sell is disabled", async () => {
    api.getPortfolioOverview.mockResolvedValue(overview({ positions: [] }));
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    expect(await screen.findByText("You don’t own ORCL")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sell" })).toBeDisabled();
  });

  it("market closed: no Buy/Sell, shows when it opens", async () => {
    api.getMarketStatus.mockResolvedValue(CLOSED);
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    expect(await screen.findByText("Trading opens in 14h 2m")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buy" })).toBeNull();
  });

  it("agreement not accepted: explains, no trade buttons", async () => {
    api.getPortfolioOverview.mockResolvedValue(overview({ summary: { agreement_accepted: false } }));
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    expect(await screen.findByRole("note")).toHaveTextContent("paper-trading agreement");
    expect(screen.queryByRole("button", { name: "Buy" })).toBeNull();
  });

  it("load error offers retry", async () => {
    api.getPortfolioOverview.mockRejectedValueOnce(new Error("x"));
    render(<PositionScreen symbol="ORCL" currentPrice={100} />);
    fireEvent.click(await screen.findByRole("button", { name: /Try again/ }));
    expect(await screen.findByText("$1,000.00")).toBeInTheDocument();
  });
});

describe("PortfolioTab (desktop) on the shared logic", () => {
  it("renders position and buys", async () => {
    api.manualBuy.mockResolvedValue({ status: "executed" });
    render(<PortfolioTab symbol="ORCL" currentPrice={100} />);
    expect(await screen.findByText("YOUR POSITION — ORCL")).toBeInTheDocument();
    fireEvent.click(await screen.findByText("▲ BUY"));
    fireEvent.change(screen.getByPlaceholderText("150.00"), { target: { value: "100" } });
    fireEvent.click(screen.getByText("Confirm BUY"));
    await waitFor(() => expect(api.manualBuy).toHaveBeenCalledWith("ORCL", { amountUsd: 100 }));
  });
});
