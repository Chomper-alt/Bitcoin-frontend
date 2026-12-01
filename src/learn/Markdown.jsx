// src/learn/Markdown.jsx
// Small renderer for the academy books. Supports the subset the books use:
// ### / #### headings, paragraphs, - and 1. lists, | tables |, --- rules,
// > callouts (labelled "Key idea", "Practice", "Example" or "Warning"),
// and inline **bold**, *italic* and `code`. Output is plain React elements.
import React from "react";

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;

function renderInline(text, keyPrefix = "i") {
  return text.split(INLINE).filter(Boolean).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={key}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={key}>{part.slice(1, -1)}</em>;
    return part;
  });
}

const CALLOUTS = {
  "key idea": "key",
  practice: "practice",
  example: "example",
  warning: "warning",
};

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

function parseBlocks(source) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }
    if (/^#{3,4}\s/.test(trimmed)) {
      const level = trimmed.startsWith("####") ? 4 : 3;
      blocks.push({ type: "heading", level, text: trimmed.replace(/^#{3,4}\s+/, "") });
      i++;
      continue;
    }
    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: "rule" });
      i++;
      continue;
    }
    if (trimmed.startsWith(">")) {
      const quote = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const text = quote.join("\n");
      const label = /^\*\*([^*:]+):?\*\*:?\s*/.exec(text);
      const kind = label ? CALLOUTS[label[1].trim().toLowerCase()] : null;
      blocks.push({
        type: "callout",
        kind: kind || "key",
        label: label ? label[1].trim().replace(/:$/, "") : null,
        body: label ? text.slice(label[0].length) : text,
      });
      continue;
    }
    if (trimmed.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i]);
        i++;
      }
      const [head, , ...body] = rows;
      blocks.push({ type: "table", head: splitRow(head), rows: body.map(splitRow) });
      continue;
    }
    if (/^[-*]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
      const ordered = /^\d+\.\s/.test(trimmed);
      const items = [];
      while (i < lines.length && (ordered ? /^\d+\.\s/ : /^[-*]\s/).test(lines[i].trim())) {
        items.push(lines[i].trim().replace(ordered ? /^\d+\.\s+/ : /^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{3,4}\s|>|\||[-*]\s|\d+\.\s|---+$)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", text: para.join(" ") });
  }
  return blocks;
}

const renderCalloutBody = (body, key) =>
  body.split(/\n{2,}|\n(?=[-*]\s)/).map((chunk, j) => {
    const lines = chunk.split("\n");
    if (lines.every((l) => /^[-*]\s/.test(l))) {
      return (
        <ul key={`${key}-${j}`}>
          {lines.map((l, k) => (
            <li key={k}>{renderInline(l.replace(/^[-*]\s+/, ""), `${key}-${j}-${k}`)}</li>
          ))}
        </ul>
      );
    }
    return <p key={`${key}-${j}`}>{renderInline(lines.join(" "), `${key}-${j}`)}</p>;
  });

export default function Markdown({ source }) {
  const blocks = parseBlocks(source);
  return (
    <div className="md">
      {blocks.map((b, idx) => {
        const key = `b${idx}`;
        switch (b.type) {
          case "heading":
            return b.level === 3 ? <h3 key={key}>{renderInline(b.text, key)}</h3> : <h4 key={key}>{renderInline(b.text, key)}</h4>;
          case "rule":
            return <hr key={key} />;
          case "callout":
            return (
              <aside key={key} className={`md-callout ${b.kind}`}>
                {b.label && <span className="md-callout-label">{b.label}</span>}
                {renderCalloutBody(b.body, key)}
              </aside>
            );
          case "table":
            return (
              <div key={key} className="md-table-wrap">
                <table className="md-table">
                  <thead>
                    <tr>{b.head.map((h, j) => <th key={j}>{renderInline(h, `${key}-h${j}`)}</th>)}</tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r}>{row.map((cell, c) => <td key={c}>{renderInline(cell, `${key}-${r}-${c}`)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={key}>
                {b.items.map((item, j) => <li key={j}>{renderInline(item, `${key}-${j}`)}</li>)}
              </Tag>
            );
          }
          default:
            return <p key={key}>{renderInline(b.text, key)}</p>;
        }
      })}
    </div>
  );
}
