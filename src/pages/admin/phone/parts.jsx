// pages/admin/phone/parts.jsx — small building blocks for the phone admin
// sections: help text, result banner, loading/empty, list items, fields.
import { AlertTriangle, CheckCircle2, X, XCircle } from "lucide-react";
import { plainMsg } from "../../../features/admin/adminApi";
import { Button, Skeleton, cx } from "../../../ui";

export const Note = ({ children }) => <p className="sb-adm__note">{children}</p>;
export const Loading = () => <><Skeleton height={64} radius={12} /><div className="sb-adm__gap" /><Skeleton height={64} radius={12} /></>;
export const Empty = ({ children }) => <p className="sb-adm__empty">{children}</p>;
export const H2 = ({ children }) => <h2 className="sb-adm__h2">{children}</h2>;

const ICON = { success: CheckCircle2, warning: AlertTriangle, error: XCircle };

/** msg: { type: success|warning|error, text, action?: { label } } */
export function Banner({ msg, onClose, onAction }) {
  if (!msg) return null;
  const Icon = ICON[msg.type] ?? AlertTriangle;
  return (
    <div className={cx("sb-adm__banner", `is-${msg.type}`)} role={msg.type === "error" ? "alert" : "status"}>
      <Icon size={18} aria-hidden className="sb-adm__bicon" />
      <span className="sb-adm__btext">{plainMsg(msg.text)}</span>
      {msg.action && onAction && <Button size="sm" variant="secondary" onClick={() => onAction(msg.action)}>{msg.action.label}</Button>}
      {onClose && <button type="button" className="sb-adm__bclose" onClick={onClose} aria-label="Dismiss"><X size={16} aria-hidden /></button>}
    </div>
  );
}

export const List = ({ children }) => <ul className="sb-adm__list">{children}</ul>;

/** One record: title, sub-lines, optional tag, actions underneath. */
export function Item({ title, tag, lines = [], actions }) {
  return (
    <li className="sb-adm__item">
      <div className="sb-adm__itop">
        <span className="sb-adm__ititle">{title}</span>
        {tag}
      </div>
      {lines.filter(Boolean).map((l, i) => <p key={i} className="sb-adm__iline">{l}</p>)}
      {actions && <div className="sb-adm__iacts">{actions}</div>}
    </li>
  );
}

export function Field({ label, ...input }) {
  return (
    <label className="sb-adm__field">
      <span>{label}</span>
      <input {...input} />
    </label>
  );
}

/** Label/value rows. */
export function Facts({ rows }) {
  return (
    <dl className="sb-adm__facts">
      {rows.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}
