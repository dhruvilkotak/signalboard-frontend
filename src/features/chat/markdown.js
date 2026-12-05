// features/chat/markdown.js — tiny markdown parser for AI answers (no React).
// Blocks: h1/h2/h3, bullet, numbered, code fence, paragraph, gap.
// Inline: **bold**, *italic*, `code`.

export function parseBlocks(text = "") {
  const lines = String(text).split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const code = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      out.push({ type: "code", text: code.join("\n") });
      continue;
    }
    if (!line.trim()) { if (out.length && out.at(-1).type !== "gap") out.push({ type: "gap" }); continue; }
    const h = line.match(/^(#{1,3}) (.*)$/);
    if (h) { out.push({ type: `h${h[1].length}`, text: h[2] }); continue; }
    if (/^[-*] /.test(line)) { out.push({ type: "li", text: line.slice(2) }); continue; }
    const n = line.match(/^(\d+)\. (.*)$/);
    if (n) { out.push({ type: "ol", num: n[1], text: n[2] }); continue; }
    out.push({ type: "p", text: line });
  }
  while (out.at(-1)?.type === "gap") out.pop();
  return out;
}

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;

export function parseInline(text = "") {
  return String(text).split(INLINE).filter(Boolean).map((part) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return { t: "b", v: part.slice(2, -2) };
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) return { t: "code", v: part.slice(1, -1) };
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return { t: "i", v: part.slice(1, -1) };
    return { t: "text", v: part };
  });
}
