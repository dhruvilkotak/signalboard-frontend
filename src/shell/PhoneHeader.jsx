// shell/PhoneHeader.jsx — compact top bar on phones:
// logo · portfolio value (goes to Home) · feed dot
// (green live, grey market closed, red offline).
import { money } from "../lib/format";
import "./PhoneHeader.css";

export default function PhoneHeader({ portfolioValue, feed = { state: "offline", label: "Offline", aria: "Live prices offline" }, onOpenPortfolio }) {
  return (
    <header className="sb-phead">
      <span className="sb-phead__logo">SignalBoard</span>
      <div className="sb-phead__right">
        {portfolioValue && (
          <button type="button" className="sb-phead__value" onClick={onOpenPortfolio} aria-label="Open your portfolio">
            <span className="sb-phead__amount">{money(portfolioValue.total_value ?? 0)}</span>
            <span className="sb-phead__paper">Paper</span>
          </button>
        )}
        <span
          className={`sb-phead__dot is-${feed.state}`}
          role="status"
          aria-label={feed.aria}
          title={feed.label}
        />
      </div>
    </header>
  );
}
