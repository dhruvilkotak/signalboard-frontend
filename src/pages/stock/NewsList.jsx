// pages/stock/NewsList.jsx — articles as tappable cards (open in a new tab).
import { timeAgo } from "../../features/news/useNews";
import { Skeleton } from "../../ui";

export default function NewsList({ symbol, news, limit }) {
  const { articles, loading, error } = news;
  if (loading) {
    return (
      <div className="sb-news" aria-busy="true">
        {[0, 1].map((i) => <div key={i} className="sb-news__card"><Skeleton width="30%" /><Skeleton /><Skeleton width="80%" /></div>)}
      </div>
    );
  }
  if (error) return <p className="sb-sp__muted">Couldn’t load news right now.</p>;
  if (articles.length === 0) return <p className="sb-sp__muted">No recent news for {symbol}.</p>;

  const shown = limit ? articles.slice(0, limit) : articles;
  return (
    <ul className="sb-news">
      {shown.map((a, i) => (
        <li key={a.id || i}>
          <a className="sb-news__card" href={a.url} target="_blank" rel="noreferrer">
            <span className="sb-news__meta">{a.source}{a.created_at ? ` · ${timeAgo(a.created_at)}` : ""}</span>
            <span className="sb-news__headline">{a.headline}</span>
            {a.summary && <span className="sb-news__summary">{a.summary}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
