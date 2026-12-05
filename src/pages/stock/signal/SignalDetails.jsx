// pages/stock/signal/SignalDetails.jsx — the supporting analysis, sized for
// phones: key factors, bull vs bear case, retail sentiment, insider trades.
import { fmtFilingDate, fmtMoneyShort } from "../../../features/signals/signalInfo";
import { money } from "../../../lib/format";

export function KeyFactors({ factors }) {
  if (!factors?.length) return null;
  return (
    <section className="sb-sig__sec" aria-labelledby="sb-kf">
      <h3 id="sb-kf" className="sb-sig__h">Key factors</h3>
      <ul className="sb-sig__chips">
        {factors.map((f, i) => <li key={`${f}-${i}`}>{f}</li>)}
      </ul>
    </section>
  );
}

export function BullBear({ bull, bear }) {
  if (!bull && !bear) return null;
  return (
    <section className="sb-sig__sec" aria-label="Bull and bear case">
      {bull && (
        <div className="sb-sig__case sb-sig__case--bull">
          <h3 className="sb-sig__h">Bull case</h3>
          <p>{bull}</p>
        </div>
      )}
      {bear && (
        <div className="sb-sig__case sb-sig__case--bear">
          <h3 className="sb-sig__h">Bear case</h3>
          <p>{bear}</p>
        </div>
      )}
    </section>
  );
}

export function Sentiment({ sentiment }) {
  if (!sentiment?.sentiment_label) return null;
  const bull = sentiment.bullish_pct || 50;
  const bear = sentiment.bearish_pct || 50;
  const tone = sentiment.sentiment_label === "Bullish" ? "up" : sentiment.sentiment_label === "Bearish" ? "down" : "amber";
  return (
    <section className="sb-sig__sec" aria-labelledby="sb-sent">
      <div className="sb-sig__row">
        <h3 id="sb-sent" className="sb-sig__h">Retail sentiment</h3>
        <span className={`sb-sig__label sb-sig__label--${tone}`}>{sentiment.sentiment_label}</span>
      </div>
      <div className="sb-sig__bar" role="img" aria-label={`${bull}% bullish, ${bear}% bearish`}>
        <span className="sb-sig__bar-up" style={{ width: `${bull}%` }} />
        <span className="sb-sig__bar-down" style={{ width: `${bear}%` }} />
      </div>
      <div className="sb-sig__row sb-sig__small">
        <span className="sb-up">{bull}% bullish</span>
        <span className="sb-down">{bear}% bearish</span>
      </div>
      <p className="sb-sig__small sb-sig__muted">
        StockTwits · {sentiment.message_volume || 0} messages · {(sentiment.watchlist_count || 0).toLocaleString()} watching
      </p>
    </section>
  );
}

const TRADE_TONE = { Purchase: "up", Sale: "down", Award: "blue" };

export function Insiders({ trades, summary }) {
  if (!trades) return null;
  return (
    <section className="sb-sig__sec" aria-labelledby="sb-ins">
      <h3 id="sb-ins" className="sb-sig__h">Insider activity <span className="sb-sig__muted">· SEC Form 4, 90 days</span></h3>
      {trades.length === 0 ? (
        <p className="sb-sig__small sb-sig__muted">No insider filings in the last 90 days.</p>
      ) : (
        <ul className="sb-sig__trades">
          {trades.map((t, i) => (
            <li key={`${t.name || "insider"}-${t.date || i}-${i}`} className={`sb-sig__trade sb-sig__trade--${TRADE_TONE[t.type] || "flat"}`}>
              <span className="sb-sig__trade-who">
                <span className="sb-sig__trade-name">{t.name || "Unknown insider"}</span>
                <span className="sb-sig__small sb-sig__muted">
                  {[t.type || "Activity", t.role && t.role !== "Insider" ? t.role : null, fmtFilingDate(t.date), t.is_10b5 ? "10b5-1 plan" : null]
                    .filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="sb-sig__trade-amt">
                <span className="sb-sig__trade-value">{fmtMoneyShort(t.total_value)}</span>
                <span className="sb-sig__small sb-sig__muted">
                  {t.shares ? `${Number(t.shares).toLocaleString()} sh` : "—"}{t.price != null ? ` @ ${money(t.price)}` : ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {summary && <p className="sb-sig__small sb-sig__muted">{summary}</p>}
    </section>
  );
}
