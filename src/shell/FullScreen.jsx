// shell/FullScreen.jsx — a screen that covers everything on phones (chat,
// stock page). `back` shows "‹" on the left; otherwise "×" on the right.
import { ChevronLeft, X } from "lucide-react";
import { cx } from "../ui";
import "./FullScreen.css";

export default function FullScreen({ title, onClose, closeLabel = "Close", back = false, flush = false, children }) {
  const closeBtn = (
    <button type="button" className="sb-full__close" onClick={onClose} aria-label={closeLabel}>
      {back ? <ChevronLeft size={24} aria-hidden /> : <X size={22} aria-hidden />}
    </button>
  );
  return (
    <div className="sb-full" role="dialog" aria-modal="true" aria-label={title}>
      <header className={cx("sb-full__head", back && "sb-full__head--back")}>
        {back && closeBtn}
        <h1 className="sb-full__title">{title}</h1>
        {!back && closeBtn}
      </header>
      <div className={cx("sb-full__body", flush && "sb-full__body--flush")}>{children}</div>
    </div>
  );
}
