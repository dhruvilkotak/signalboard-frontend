// ui/Toast.jsx — short message floating above the bottom of the screen.
// tone: ok | err. Announced to screen readers.
import { cx } from "./cx";
import "./Toast.css";

export default function Toast({ tone = "ok", children }) {
  if (!children) return null;
  return (
    <div className={cx("sb-toast", `sb-toast--${tone}`)} role={tone === "err" ? "alert" : "status"}>
      {children}
    </div>
  );
}
