// ui/Change.jsx — coloured price change: "+$3.10 (+1.23%)".
// show: "both" | "pct" | "amount"
import { direction, signedMoney, signedPct } from "../lib/format";
import { cx } from "./cx";
import "./Change.css";

export default function Change({ amount, pct, show = "both", className }) {
  const dir = direction(Number.isFinite(pct) ? pct : amount);
  const text =
    show === "pct"    ? signedPct(pct) :
    show === "amount" ? signedMoney(amount) :
    `${signedMoney(amount)} (${signedPct(pct)})`;
  return <span className={cx("sb-change", `sb-change--${dir}`, className)}>{text}</span>;
}
