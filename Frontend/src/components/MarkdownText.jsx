import React from "react";

// Renders the small markdown subset Gemini uses in its answers: headings,
// quotes, rules, bullet and numbered lists, **bold**, *italic* and `code`. Text stays plain
// React nodes, so nothing the model returns is ever injected as HTML.
const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;

const renderInline = (text) =>
  text.split(INLINE).map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**"))
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*"))
      return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`"))
      return <code key={i}>{part.slice(1, -1)}</code>;
    return part;
  });

export function MarkdownText({ text, style }) {
  return (
    <div style={style}>
      {String(text ?? "")
        .trim()
        .split("\n")
        .map((line, i) => {
          const heading = line.match(/^\s*#{1,6}\s+(.*)$/);
          if (heading)
            return (
              <div key={i} style={{ fontWeight: 700, margin: "10px 0 4px" }}>
                {renderInline(heading[1])}
              </div>
            );

          if (/^\s*([*_-])(\s*\1){2,}\s*$/.test(line))
            return (
              <div
                key={i}
                style={{
                  borderTop: "1px solid rgba(255, 255, 255, 0.2)",
                  margin: "10px 0",
                }}
              />
            );

          const item = line.match(/^(\s*)([*-]|\d+\.)\s+(.*)$/);
          if (item)
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: "8px",
                  marginLeft: `${Math.min(item[1].length, 8) * 4}px`,
                }}
              >
                <span>{/\d/.test(item[2]) ? item[2] : "•"}</span>
                <span>{renderInline(item[3])}</span>
              </div>
            );

          const quote = line.match(/^\s*>\s?(.*)$/);
          if (quote)
            return (
              <div
                key={i}
                style={{
                  borderLeft: "3px solid rgba(165, 180, 252, 0.6)",
                  paddingLeft: "10px",
                }}
              >
                {renderInline(quote[1])}
              </div>
            );

          if (!line.trim()) return <div key={i} style={{ height: "8px" }} />;
          return <div key={i}>{renderInline(line)}</div>;
        })}
    </div>
  );
}
