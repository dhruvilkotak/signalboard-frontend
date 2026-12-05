// features/chat/askAi.js — "Ask AI about NVDA" from anywhere: opens the Chat
// tab with that stock as context (App listens for the event).
import { useEffect, useRef } from "react";

export const ASK_AI_EVENT = "sb:ask-ai";

export const askAi = (symbol) =>
  window.dispatchEvent(new CustomEvent(ASK_AI_EVENT, { detail: { symbol } }));

export function useAskAi(handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const on = (e) => ref.current?.(e.detail?.symbol || "");
    window.addEventListener(ASK_AI_EVENT, on);
    return () => window.removeEventListener(ASK_AI_EVENT, on);
  }, []);
}
