// pages/chat/ContextSheet.jsx — pick which stock the question is about.
import { Sheet, cx } from "../../ui";

export default function ContextSheet({ open, symbol, symbols, onPick, onClose }) {
  const pick = (s) => { onPick(s); onClose(); };
  return (
    <Sheet open={open} title="What’s it about?" onClose={onClose}>
      <p className="sb-pt__small sb-pt__muted sb-chat__sheetnote">The AI gets that stock’s latest data with your question.</p>
      <div className="sb-chat__picks" role="radiogroup" aria-label="Stock for context">
        {["", ...symbols].map((s) => (
          <button key={s || "any"} type="button" role="radio" aria-checked={symbol === s}
                  className={cx("sb-chip", symbol === s && "is-on")} onClick={() => pick(s)}>
            {s || "Any stock"}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
