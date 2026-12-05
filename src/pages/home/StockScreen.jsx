// pages/home/StockScreen.jsx — one stock full screen on phones (StockPage).
// Uses the watchlist quote when there is one; otherwise fetches its own
// (e.g. opened from search). Offers "+ Watch" for stocks you don't follow.
import { useAuthContext } from "../../App";
import { usePrices } from "../../features/quotes/usePrices";
import FullScreen from "../../shell/FullScreen";
import { Button } from "../../ui";
import StockPage from "../stock/StockPage";

const NONE = [];

export default function StockScreen({ symbol, quote, inWatchlist, canAdd, onAdd, onClose }) {
  const { isAdmin } = useAuthContext();
  const own = usePrices(quote ? NONE : [symbol]);
  const price = quote ?? own.prices[symbol];

  const action = !inWatchlist && canAdd
    ? <Button size="sm" variant="secondary" onClick={() => onAdd(symbol)}>+ Watch</Button>
    : null;

  return (
    <FullScreen title={symbol} back flush onClose={onClose} closeLabel="Back" action={action}>
      <StockPage symbol={symbol} quote={price} isAdmin={isAdmin} />
    </FullScreen>
  );
}
