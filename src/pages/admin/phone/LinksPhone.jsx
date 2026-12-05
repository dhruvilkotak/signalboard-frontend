// pages/admin/phone/LinksPhone.jsx — consoles and dashboards, one tap each.
import { ExternalLink } from "lucide-react";
import { ADMIN_LINKS } from "../../../components/admin/QuickLinks";

export default function LinksPhone() {
  return (
    <ul className="sb-more__list">
      {ADMIN_LINKS.map((l) => (
        <li key={l.url}>
          <a className="sb-adm__linkrow" href={l.url} target="_blank" rel="noreferrer">
            <span aria-hidden className="sb-adm__emoji">{l.icon}</span>
            <span className="sb-adm__linklabel">{l.label}<small>{new URL(l.url).hostname.replace(/^www\./, "")}</small></span>
            <ExternalLink size={16} aria-hidden className="sb-pt__muted" />
          </a>
        </li>
      ))}
    </ul>
  );
}
