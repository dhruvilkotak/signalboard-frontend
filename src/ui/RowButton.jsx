// ui/RowButton.jsx — full-width tappable row: icon · label + hint · value · ›
// Used for list menus (More, stock page sections).
import { ChevronRight } from "lucide-react";
import { cx } from "./cx";
import "./RowButton.css";

export default function RowButton({ icon: Icon, label, hint, value, tone, onClick, className }) {
  return (
    <button type="button" className={cx("sb-rowbtn", tone && `sb-rowbtn--${tone}`, className)} onClick={onClick}>
      {Icon && <Icon size={20} aria-hidden className="sb-rowbtn__icon" />}
      <span className="sb-rowbtn__text">
        <span className="sb-rowbtn__label">{label}</span>
        {hint && <span className="sb-rowbtn__hint">{hint}</span>}
      </span>
      {value != null && <span className="sb-rowbtn__value">{value}</span>}
      <ChevronRight size={18} aria-hidden className="sb-rowbtn__chev" />
    </button>
  );
}
