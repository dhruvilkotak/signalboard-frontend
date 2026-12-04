// shell/ChatScreen.jsx — AI Chat full screen on phones (opened from the
// header). Covers the tab bar so the message box sits at the very bottom.
import { X } from "lucide-react";
import "./ChatScreen.css";

export default function ChatScreen({ onClose, children }) {
  return (
    <div className="sb-chatscreen" role="dialog" aria-modal="true" aria-label="AI Chat">
      <header className="sb-chatscreen__head">
        <h1 className="sb-chatscreen__title">AI Chat</h1>
        <button type="button" className="sb-chatscreen__close" onClick={onClose} aria-label="Close chat">
          <X size={22} aria-hidden />
        </button>
      </header>
      <div className="sb-chatscreen__body">{children}</div>
    </div>
  );
}
