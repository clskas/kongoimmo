/**
 * Rendu markdown minimal pour les guides utilisateur (sans dépendance externe).
 */
import { ReactNode } from "react";

type Props = { content: string };

function renderLine(line: string, key: number) {
  if (line.startsWith("### ")) {
    return (
      <h3 key={key} className="mb-1 mt-3 text-[11px] font-bold text-ink">
        {line.slice(4)}
      </h3>
    );
  }
  if (line.startsWith("## ")) {
    return (
      <h2 key={key} className="mb-1.5 mt-4 text-xs font-bold text-earth">
        {line.slice(3)}
      </h2>
    );
  }
  if (line.startsWith("# ")) {
    return null;
  }
  if (line.startsWith("> ")) {
    return (
      <blockquote
        key={key}
        className="my-2 border-l-2 border-gold bg-cream px-2 py-1 text-[10px] text-gray-600"
      >
        {line.slice(2).replace(/\*\*/g, "")}
      </blockquote>
    );
  }
  if (line.startsWith("- ")) {
    return (
      <li key={key} className="ml-3 list-disc text-[10px] leading-relaxed text-gray-700">
        {inlineFormat(line.slice(2))}
      </li>
    );
  }
  if (line.startsWith("|") && line.includes("|")) {
    if (/^\|[\s-|]+\|$/.test(line.trim())) return null;
    const cells = line.split("|").filter(Boolean).map((c) => c.trim());
    if (cells.length === 0) return null;
    const isHeader = cells.every((c) => c.length < 40);
    return (
      <div
        key={key}
        className={`grid grid-cols-2 gap-1 border-b border-sand py-1 text-[9px] ${
          isHeader ? "font-semibold text-ink" : "text-gray-600"
        }`}
      >
        {cells.map((c, i) => (
          <span key={i}>{inlineFormat(c)}</span>
        ))}
      </div>
    );
  }
  if (line.trim() === "---") {
    return <hr key={key} className="my-3 border-sand" />;
  }
  if (line.trim() === "") {
    return <div key={key} className="h-1" />;
  }
  if (line.startsWith("```")) {
    return null;
  }
  return (
    <p key={key} className="text-[10px] leading-relaxed text-gray-700">
      {inlineFormat(line)}
    </p>
  );
}

function inlineFormat(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && !part.startsWith("**")) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-sand px-0.5 text-[9px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function MarkdownArticle({ content }: Props) {
  const lines = content.split("\n");
  const skipMermaid = { active: false };

  const elements: ReactNode[] = [];
  lines.forEach((line, i) => {
    if (line.trim() === "```mermaid") {
      skipMermaid.active = true;
      return;
    }
    if (skipMermaid.active) {
      if (line.trim() === "```") skipMermaid.active = false;
      else if (line.trim().startsWith("flowchart") || line.trim().startsWith("sequenceDiagram")) {
        elements.push(
          <div
            key={`mermaid-${i}`}
            className="my-2 rounded-lg border border-sand bg-cream p-2 text-center text-[9px] text-gray-500"
          >
            📊 Schéma — voir la version complète dans docs/utilisateur/
          </div>
        );
      }
      return;
    }
    elements.push(renderLine(line, i));
  });

  return <article className="max-w-none">{elements}</article>;
}
