// ui/Button.jsx — the one button for the new UI.
// variant: primary (mint) | secondary | ghost | danger · size: sm | md | lg
import { cx } from "./cx";
import "./Button.css";

export default function Button({
  variant = "primary", size = "md", block = false, loading = false,
  disabled, type = "button", className, children, ...rest
}) {
  return (
    <button
      type={type}
      className={cx("sb-btn", `sb-btn--${variant}`, `sb-btn--${size}`, block && "sb-btn--block", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="sb-btn__spinner" aria-hidden /> : null}
      <span className="sb-btn__label">{children}</span>
    </button>
  );
}
