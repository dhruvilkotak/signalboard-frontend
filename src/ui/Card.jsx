// ui/Card.jsx — surface block. `as` lets a card be a section, link or button.
import { cx } from "./cx";
import "./Card.css";

export default function Card({ as: Tag = "div", padded = true, className, children, ...rest }) {
  return (
    <Tag className={cx("sb-card", padded && "sb-card--padded", className)} {...rest}>
      {children}
    </Tag>
  );
}
