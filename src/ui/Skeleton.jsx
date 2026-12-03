// ui/Skeleton.jsx — shimmering placeholder while data loads.
import { cx } from "./cx";
import "./Skeleton.css";

export default function Skeleton({ width = "100%", height = 14, radius = 6, className }) {
  return (
    <span
      className={cx("sb-skeleton", className)}
      style={{ width, height, borderRadius: radius }}
      aria-hidden
    />
  );
}
