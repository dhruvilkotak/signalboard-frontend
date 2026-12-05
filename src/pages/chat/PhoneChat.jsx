// pages/chat/PhoneChat.jsx — the Chat tab on phones: a stock chip for
// context, bubbles, example questions on a new chat, and a message box with a
// send button. ✎ starts a new chat. Opens preset to a stock from "Ask AI".
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, SquarePen, Sparkles, X } from "lucide-react";
import { EXAMPLES, useChat } from "../../features/chat/useChat";
import { cx } from "../../ui";
import ChatMessage from "./ChatMessage";
import ContextSheet from "./ContextSheet";
import "../home/PhoneHome.css";
import "../portfolio/portfolio.css";
import "./chat.css";

const SHOWN = 3;

export default function PhoneChat({ watchlist = [], initialSymbol = "" }) {
  const chat = useChat(initialSymbol);
  const { symbol, setSymbol, loading, messages } = chat;
  const [input, setInput] = useState("");
  const [picking, setPicking] = useState(false);
  const [moreIdeas, setMoreIdeas] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (messages.length) endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }, [messages.length, loading]);

  const submit = (e) => {
    e?.preventDefault();
    if (chat.send(input)) setInput("");
  };
  const symbols = [...new Set([...(symbol ? [symbol] : []), ...watchlist])];
  const fresh = messages.length === 0;

  return (
    <section className="sb-chat" aria-label="Chat">
      <div className="sb-pt__head sb-chat__head">
        <h1 className="sb-pt__h1">Chat</h1>
        <span className="sb-chat__tools">
          {symbol ? (
            <span className="sb-chat__ctx is-on">
              <button type="button" onClick={() => setPicking(true)} aria-label={`About ${symbol}. Change stock`}>About: {symbol}</button>
              <button type="button" onClick={() => setSymbol("")} aria-label="Clear stock"><X size={14} aria-hidden /></button>
            </span>
          ) : (
            <button type="button" className="sb-chat__ctx" onClick={() => setPicking(true)} aria-label="About any stock. Pick a stock">
              About: any stock <ChevronDown size={14} aria-hidden />
            </button>
          )}
          {!fresh && (
            <button type="button" className="sb-home__refresh" onClick={() => { chat.reset(); setInput(""); }} aria-label="New chat">
              <SquarePen size={18} aria-hidden />
            </button>
          )}
        </span>
      </div>

      <div className="sb-chat__scroll">
        {fresh ? (
          <div className="sb-chat__empty">
            <Sparkles size={28} className="sb-chat__spark" aria-hidden />
            <p className="sb-chat__title">{symbol ? `Ask about ${symbol}` : "Ask about any stock"}</p>
            <p className="sb-pt__small sb-pt__muted">Short, data-backed answers on your stocks, ETFs and signals.</p>
            <ul className="sb-chat__ideas">
              {(moreIdeas ? EXAMPLES : EXAMPLES.slice(0, SHOWN)).map((q) => (
                <li key={q}><button type="button" onClick={() => chat.send(q)}>{q}</button></li>
              ))}
            </ul>
            {!moreIdeas && (
              <button type="button" className="sb-chat__more" onClick={() => setMoreIdeas(true)}>
                More ideas <ChevronDown size={14} aria-hidden />
              </button>
            )}
          </div>
        ) : (
          <ul className="sb-chat__list" aria-live="polite">
            {messages.map((m, i) => <ChatMessage key={i} m={m} onRetry={chat.retry} />)}
            {loading && (
              <li className="sb-chat__msg is-ai sb-chat__thinking" role="status">
                <span className="sb-chat__dots" aria-hidden><i /><i /><i /></span>
                thinking{symbol ? ` about ${symbol}` : ""}…
              </li>
            )}
          </ul>
        )}
        <div ref={endRef} />
      </div>

      <form className="sb-chat__composer" onSubmit={submit}>
        <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} disabled={loading}
               placeholder={symbol ? `Ask about ${symbol}…` : "Ask anything…"} aria-label="Message" enterKeyHint="send" />
        <button type="submit" className={cx("sb-chat__send")} disabled={loading || !input.trim()} aria-label="Send">
          <ArrowUp size={18} aria-hidden />
        </button>
      </form>

      <ContextSheet open={picking} symbol={symbol} symbols={symbols} onPick={setSymbol} onClose={() => setPicking(false)} />
    </section>
  );
}
