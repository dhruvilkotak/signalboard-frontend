// pages/chat/ChatMessage.jsx — one chat bubble. AI answers are formatted
// (headings, bullets, bold, code); a failed answer offers Try again.
import { parseBlocks, parseInline } from "../../features/chat/markdown";
import { cx } from "../../ui";

function Inline({ text }) {
  return parseInline(text).map((p, i) =>
    p.t === "b" ? <strong key={i}>{p.v}</strong>
    : p.t === "i" ? <em key={i}>{p.v}</em>
    : p.t === "code" ? <code key={i}>{p.v}</code>
    : <span key={i}>{p.v}</span>);
}

export function Markdown({ text }) {
  return parseBlocks(text).map((b, i) => {
    switch (b.type) {
      case "gap": return <div key={i} className="sb-md__gap" />;
      case "h1": case "h2": case "h3": return <p key={i} className={`sb-md__${b.type}`}><Inline text={b.text} /></p>;
      case "li": return <p key={i} className="sb-md__li"><span aria-hidden>•</span><span><Inline text={b.text} /></span></p>;
      case "ol": return <p key={i} className="sb-md__li"><span>{b.num}.</span><span><Inline text={b.text} /></span></p>;
      case "code": return <pre key={i} className="sb-md__pre">{b.text}</pre>;
      default: return <p key={i} className="sb-md__p"><Inline text={b.text} /></p>;
    }
  });
}

export default function ChatMessage({ m, onRetry }) {
  const mine = m.role === "user";
  return (
    <li className={cx("sb-chat__msg", mine ? "is-me" : "is-ai", m.error && "is-err")}>
      {mine ? m.content : m.error ? (
        <>
          <p className="sb-md__p">Couldn’t get an answer. {m.content && <span className="sb-chat__why">({m.content})</span>}</p>
          <button type="button" className="sb-chat__retry" onClick={onRetry}>Try again</button>
        </>
      ) : <Markdown text={m.content} />}
    </li>
  );
}
