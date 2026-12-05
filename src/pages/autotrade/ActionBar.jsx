// pages/autotrade/ActionBar.jsx — Add · Reduce · Pause/Resume · Stop, each
// with its own icon and colour.
import { Minus, Pause, Play, Plus, Square } from "lucide-react";
import { cx } from "../../ui";

export default function ActionBar({ paused, onAction }) {
  const items = [
    { id: "add", label: "Add", Icon: Plus, tone: "up" },
    { id: "reduce", label: "Reduce", Icon: Minus, tone: "blue" },
    paused
      ? { id: "pause", label: "Resume", Icon: Play, tone: "up" }
      : { id: "pause", label: "Pause", Icon: Pause, tone: "amber" },
    { id: "stop", label: "Stop", Icon: Square, tone: "down" },
  ];
  return (
    <div className="sb-at__actions" role="group" aria-label="Strategy actions">
      {items.map(({ id, label, Icon, tone }) => (
        <button key={label} type="button" className={cx("sb-at__act", `sb-at__act--${tone}`)} onClick={() => onAction(id)}>
          <Icon size={18} aria-hidden />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
