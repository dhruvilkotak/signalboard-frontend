// features/chat/useChat.js — one AI chat conversation. A question goes to the
// AI only when send() is called (each one counts as AI use). reset() starts
// a new chat; the stock used for context can change at any time.
import { useCallback, useState } from "react";
import { postChat } from "../../lib/api";

export const WELCOME = "Ask me anything about your stocks, ETFs, or trading signals. I'll give you a concise, data-backed answer.";

export const EXAMPLES = [
  "What is NVDA's current growth outlook?",
  "Compare MSFT vs GOOGL for next 6 months",
  "Which of my stocks has the most upside potential?",
  "Is JEPI a good income ETF right now?",
  "Should I hold SPY during a market downturn?",
  "What does a BUY signal with HIGH confidence mean?",
];

export function useChat(initialSymbol = "") {
  const [messages, setMessages] = useState([]);       // { role: user|assistant, content, error? }
  const [symbol, setSymbol] = useState(initialSymbol || "");
  const [loading, setLoading] = useState(false);

  const ask = useCallback(async (question, history) => {
    setLoading(true);
    try {
      const data = await postChat(question, symbol);
      setMessages([...history, { role: "assistant", content: data?.answer || "No answer came back. Try again." }]);
    } catch (e) {
      setMessages([...history, { role: "assistant", error: true, question,
                                 content: e?.message || "Couldn’t reach the AI." }]);
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  const send = useCallback((text) => {
    const q = (text || "").trim();
    if (!q || loading) return false;
    const history = [...messages, { role: "user", content: q }];
    setMessages(history);
    ask(q, history);
    return true;
  }, [ask, loading, messages]);

  /** Re-ask the question behind a failed answer. */
  const retry = useCallback(() => {
    const last = messages.at(-1);
    if (!last?.error || loading) return;
    ask(last.question, messages.slice(0, -1));
  }, [ask, loading, messages]);

  const reset = useCallback(() => setMessages([]), []);

  return { messages, symbol, setSymbol, loading, send, retry, reset };
}
