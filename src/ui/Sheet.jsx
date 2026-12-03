// ui/Sheet.jsx — bottom sheet on phones, centred dialog on larger screens.
// Closes on Escape, scrim tap or the close button; locks page scroll while
// open; moves focus in and gives it back on close.
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import "./Sheet.css";

export default function Sheet({ open, onClose, title, footer, className, children }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const returnTo = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") closeRef.current?.(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      returnTo?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="sb-sheet" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cx("sb-sheet__panel", className)}
      >
        <span className="sb-sheet__handle" aria-hidden />
        <header className="sb-sheet__head">
          {title ? <h2 id={titleId} className="sb-sheet__title">{title}</h2> : <span />}
          <button type="button" className="sb-sheet__close" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="sb-sheet__body">{children}</div>
        {footer ? <footer className="sb-sheet__foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
