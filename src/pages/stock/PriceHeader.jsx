// pages/stock/PriceHeader.jsx — name, big price, today's change, and the
// pre-market / after-hours price when the market isn't in regular hours.
import { marketLabel } from "../../features/quotes/chartOptions";
import { money } from "../../lib/format";
import { Change, Pill, Skeleton } from "../../ui";

export default function PriceHeader({ symbol, quote }) {
  if (!quote) {
    return (
      <div className="sb-sp__head" aria-busy="true">
        <p className="sb-sp__name">{symbol}</p>
        <Skeleton width={160} height={36} />
        <Skeleton width={120} />
      </div>
    );
  }
  const label = marketLabel(quote.market_state);
  const ext = Number.isFinite(quote.ext_price) && label ? quote.ext_price : null;
  const extPct = ext != null && quote.price ? ((ext - quote.price) / quote.price) * 100 : null;

  return (
    <div className="sb-sp__head">
      <p className="sb-sp__name">{quote.name || symbol}</p>
      <p className="sb-sp__price">{money(quote.price)}</p>
      <p className="sb-sp__line">
        <Change amount={quote.change_amt} pct={quote.change_pct} /> <span className="sb-sp__when">Today</span>
      </p>
      {ext != null && (
        <p className="sb-sp__line">
          <Change amount={ext - quote.price} pct={extPct} /> <span className="sb-sp__when">{label}</span>
        </p>
      )}
      {label && <Pill tone={label === "Closed" ? "neutral" : "blue"} className="sb-sp__badge">{label}</Pill>}
    </div>
  );
}
