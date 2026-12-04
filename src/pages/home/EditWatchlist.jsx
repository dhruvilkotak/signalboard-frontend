// pages/home/EditWatchlist.jsx — remove stocks from your watchlist (phones).
// Each tap removes right away, like the desktop "×".
import { Minus } from "lucide-react";
import { Button, Sheet } from "../../ui";
import "./EditWatchlist.css";

export default function EditWatchlist({ open, watchlist, prices, onRemove, onClose }) {
  return (
    <Sheet open={open} title="Edit watchlist" onClose={onClose}
           footer={<Button block size="lg" onClick={onClose}>Done</Button>}>
      {watchlist.length === 0 ? (
        <p className="sb-edit__empty">Your watchlist is empty.</p>
      ) : (
        <ul className="sb-edit">
          {watchlist.map((s) => (
            <li key={s} className="sb-edit__row">
              <button type="button" className="sb-edit__remove" onClick={() => onRemove(s)}
                      aria-label={`Remove ${s}`}>
                <span className="sb-edit__dot"><Minus size={16} strokeWidth={3} aria-hidden /></span>
              </button>
              <span className="sb-edit__id">
                <span className="sb-edit__sym">{s}</span>
                {prices[s]?.name && <span className="sb-edit__name">{prices[s].name}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
