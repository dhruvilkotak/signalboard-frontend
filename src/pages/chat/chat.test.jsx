import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const st = vi.hoisted(() => ({ answer: null }));
vi.mock("../../lib/api", () => ({ postChat: vi.fn(async () => st.answer()) }));

import * as api from "../../lib/api";
import { ASK_AI_EVENT, askAi, useAskAi } from "../../features/chat/askAi";
import { parseBlocks, parseInline } from "../../features/chat/markdown";
import PhoneChat from "./PhoneChat";

beforeEach(() => {
  vi.clearAllMocks();
  st.answer = async () => ({ answer: "**Short answer: yes.**\n\n- Revenue up\n- Signal: `BUY`" });
  Element.prototype.scrollIntoView = vi.fn();
});

describe("markdown", () => {
  it("blocks and inline", () => {
    expect(parseBlocks("# Title\n\n- one\n2. two\n```\ncode\n```\ntext\n\n").map((b) => b.type))
      .toEqual(["h1", "gap", "li", "ol", "code", "p"]);
    expect(parseInline("a **b** *c* `d`")).toEqual([
      { t: "text", v: "a " }, { t: "b", v: "b" }, { t: "text", v: " " }, { t: "i", v: "c" }, { t: "text", v: " " }, { t: "code", v: "d" },
    ]);
  });
});

const msg = () => screen.getByLabelText("Message");
const sendText = async (text) => {
  fireEvent.change(msg(), { target: { value: text } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send" })); });
};

describe("PhoneChat", () => {
  it("new chat shows 3 ideas, more ideas, and an idea sends right away", async () => {
    render(<PhoneChat watchlist={["NVDA", "AAPL"]} />);
    const ideas = () => within(document.querySelector(".sb-chat__ideas")).getAllByRole("button");
    expect(ideas()).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /More ideas/ }));
    expect(ideas()).toHaveLength(6);
    expect(screen.queryByRole("button", { name: "New chat" })).toBeNull();
    await act(async () => { fireEvent.click(ideas()[0]); });
    expect(api.postChat).toHaveBeenCalledWith("What is NVDA's current growth outlook?", "");
    expect(screen.getByText("Short answer: yes.").tagName).toBe("STRONG");
    expect(screen.getByText("BUY").tagName).toBe("CODE");
  });

  it("nothing is sent until you tap send; context goes with the question", async () => {
    render(<PhoneChat watchlist={["NVDA", "AAPL"]} />);
    fireEvent.change(msg(), { target: { value: "Is it a buy?" } });
    expect(api.postChat).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Pick a stock/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("radio", { name: "AAPL" }));
    expect(msg()).toHaveAttribute("placeholder", "Ask about AAPL…");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send" })); });
    expect(api.postChat).toHaveBeenCalledWith("Is it a buy?", "AAPL");
    expect(screen.getByText("Is it a buy?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear stock" }));
    expect(screen.getByRole("button", { name: /About any stock/ })).toBeInTheDocument();
  });

  it("thinking state, then error with Try again", async () => {
    let release;
    st.answer = () => new Promise((_, rej) => { release = () => rej(new Error("Server error: 500")); });
    render(<PhoneChat initialSymbol="NVDA" />);
    fireEvent.change(msg(), { target: { value: "Stop-loss?" } });
    act(() => { fireEvent.click(screen.getByRole("button", { name: "Send" })); });
    expect(screen.getByRole("status")).toHaveTextContent("thinking about NVDA");
    await act(async () => { release(); });
    expect(screen.getByText(/Couldn’t get an answer/)).toBeInTheDocument();
    st.answer = async () => ({ answer: "Around 8%." });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Try again" })); });
    expect(api.postChat).toHaveBeenLastCalledWith("Stop-loss?", "NVDA");
    expect(screen.getByText("Around 8%.")).toBeInTheDocument();
    expect(screen.queryByText(/Couldn’t get an answer/)).toBeNull();
  });

  it("New chat clears the conversation", async () => {
    render(<PhoneChat />);
    await sendText("Hi");
    fireEvent.click(screen.getByRole("button", { name: "New chat" }));
    expect(screen.queryByText("Hi")).toBeNull();
    expect(screen.getByText("Ask about any stock")).toBeInTheDocument();
  });
});

describe("Ask AI", () => {
  it("askAi() reaches listeners with the symbol", () => {
    const got = vi.fn();
    function L() { useAskAi(got); return null; }
    render(<L />);
    act(() => askAi("ORCL"));
    expect(got).toHaveBeenCalledWith("ORCL");
    expect(ASK_AI_EVENT).toBe("sb:ask-ai");
  });
});

describe("desktop Chat (now on the shared hook)", () => {
  it("still sends with the picked context", async () => {
    const { default: Chat } = await import("../Chat");
    render(<Chat watchlist={["NVDA"]} />);
    fireEvent.click(screen.getByRole("button", { name: "NVDA" }));
    fireEvent.change(screen.getByPlaceholderText("Ask anything about NVDA..."), { target: { value: "Outlook?" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send" })); });
    expect(api.postChat).toHaveBeenCalledWith("Outlook?", "NVDA");
    expect(screen.getByText("Short answer: yes.")).toBeInTheDocument();
  });
});
