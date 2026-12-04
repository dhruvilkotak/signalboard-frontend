// src/components/NewsTab.jsx
// Fetches news via backend proxy (Yahoo Finance RSS)
// Works for ANY symbol — admin tickers use cache, custom symbols fetch fresh

import { timeAgo as formatTime, useNews } from "../features/news/useNews";

export default function NewsTab({ symbol }) {
  const { articles, loading, error } = useNews(symbol);

  if (loading) return (
    <div style={s.center}>
      <div style={{ fontSize:32, marginBottom:8 }}>📰</div>
      <p style={s.muted}>Loading news for {symbol}…</p>
    </div>
  );

  if (error) return (
    <div style={s.center}>
      <div style={{ fontSize:40, marginBottom:12 }}>⚠️</div>
      <p style={s.muted}>{error}</p>
    </div>
  );

  if (articles.length === 0) return (
    <div style={s.center}>
      <div style={{ fontSize:40, marginBottom:12 }}>📭</div>
      <p style={s.muted}>No recent news for {symbol}.</p>
    </div>
  );

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <span style={s.title}>{symbol} Top Stories</span>
        <span style={s.count}>{articles.length} articles</span>
      </div>

      <div style={s.list}>
        {articles.map((a, i) => (
          <a
            key={a.id || i}
            href={a.url}
            target="_blank"
            rel="noreferrer"
            style={s.card}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#388bfd"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "#30363d"}
          >
            <div style={s.cardTop}>
              <span style={s.source}>{a.source}</span>
              <span style={s.time}>{formatTime(a.created_at)}</span>
            </div>
            <p style={s.headline}>{a.headline}</p>
            {a.summary && (
              <p style={s.summary}>{a.summary}</p>
            )}
            <span style={s.readMore}>Read more →</span>
          </a>
        ))}
      </div>
    </div>
  );
}
