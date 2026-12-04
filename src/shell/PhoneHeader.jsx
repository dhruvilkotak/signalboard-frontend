// shell/PhoneHeader.jsx — compact top bar on phones:
// logo · portfolio value (opens your portfolio) · live-feed dot.
import { money } from "../lib/format";
import "./PhoneHeader.css";

export default function PhoneHeader({ portfolioValue, connected, onOpenPortfolio }) {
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
          className={connected ? "sb-phead__dot is-live" : "sb-phead__dot"}
          role="status"
          aria-label={connected ? "Live prices connected" : "Live prices offline"}
          title={connected ? "Live" : "Offline"}
        />
      </div>
    </header>
  );
}
