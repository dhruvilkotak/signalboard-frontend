// pages/home/WatchRow.jsx — one watchlist row on phones:
// symbol + name · sparkline · price + day change. Flashes on price moves.
import { useFlash } from "../../features/quotes/useFlash";
import { direction, money, signedPct } from "../../lib/format";
import { Skeleton, Sparkline, cx } from "../../ui";

export default function WatchRow({ symbol, quote, onOpen }) {
  const flash = useFlash(quote?.price);
  const dir = direction(quote?.change_pct);

  return (
    <li>
      <button
        type="button"
        className={cx("sb-wrow", flash && `sb-wrow--flash-${flash}`)}
        onClick={() => onOpen(symbol)}
        aria-label={quote ? `${symbol}, ${money(quote.price)}, ${signedPct(quote.change_pct)} today` : symbol}
      >
        <span className="sb-wrow__id">
          <span className="sb-wrow__sym">{symbol}</span>
          <span className="sb-wrow__name">{quote?.name || " "}</span>
        </span>

        {quote ? (
          <>
            <Sparkline points={quote.spark} baseline={quote.prev_close} change={quote.change_pct} />
            <span className="sb-wrow__num">
              <span className="sb-wrow__price">{money(quote.price)}</span>
              <span className={`sb-wrow__chg sb-wrow__chg--${dir}`}>{signedPct(quote.change_pct)}</span>
            </span>
          </>
        ) : (
          <span className="sb-wrow__num">
            <Skeleton width={70} height={14} />
            <Skeleton width={52} height={18} radius={9} />
          </span>
        )}
      </button>
    </li>
  );
}
