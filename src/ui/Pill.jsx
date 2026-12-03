// ui/Pill.jsx — small rounded label: plan chips, market badge, "AI" tag.
// tone: neutral | brand | up | down | amber | blue
import { cx } from "./cx";
import "./Pill.css";

export default function Pill({ tone = "neutral", icon, className, children, ...rest }) {
  return (
    <span className={cx("sb-pill", `sb-pill--${tone}`, className)} {...rest}>
      {icon ? <span className="sb-pill__icon" aria-hidden>{icon}</span> : null}
      {children}
    </span>
  );
}
