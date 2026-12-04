// shell/ChatScreen.jsx — AI Chat full screen on phones (opened from the
// header). Covers the tab bar so the message box sits at the very bottom.
import FullScreen from "./FullScreen";

export default function ChatScreen({ onClose, children }) {
  return <FullScreen title="AI Chat" onClose={onClose} closeLabel="Close chat">{children}</FullScreen>;
}
