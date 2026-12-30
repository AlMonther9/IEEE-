/**
 * Pure Markdown text helpers for safe URL handling, soft line breaks,
 * and plain-text summaries (SEO meta descriptions, JSON-LD, card previews).
 */

/**
 * Allows only safe http(s), mailto, or relative `/...` URLs inside Markdown links.
 * Blocks `javascript:`, `data:`, `vbscript:`, and protocol-relative `//...` URLs.
 */
export function sanitizeMarkdownUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("#")) return trimmed;
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return "";
}

/**
 * Converts single newlines between plain text lines into Markdown hard line breaks
 * (`  \n`) while preserving headings, lists, blockquotes, tables, and fenced code blocks.
 * This lets non-technical admins press Enter once for a new line while still supporting
 * full CommonMark / GFM syntax.
 */
export function normalizeMarkdownSoftBreaks(raw: string): string {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let inFence = false;

  const isStructural = (line: string) =>
    /^\s*(#{1,6}\s|[-*+]\s|\d+\.\s|>\s?|```|~~~|\|.*\|$|---+$|\*\*\*+$|___+$)/.test(
      line
    );

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    const next = lines[i + 1];
    const shouldHardBreak =
      next !== undefined &&
      line.trim().length > 0 &&
      next.trim().length > 0 &&
      !isStructural(line) &&
      !isStructural(next) &&
      !line.endsWith("  ");

    out.push(shouldHardBreak ? `${line}  ` : line);
  }

  return out.join("\n");
}

/**
 * Strips Markdown formatting into clean, readable plain text for meta tags,
 * JSON-LD structured data, and short 1–2 line card summaries.
 */
export function stripMarkdown(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/\r\n?/g, "\n")
    // Fenced code blocks -> inner content
    .replace(/```[^\n]*\n([\s\S]*?)```/g, " $1 ")
    // Images ![alt](url) -> alt
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    // Links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Headings & blockquote markers
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    // List markers & GFM checkboxes
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    // Horizontal rules
    .replace(/^\s*([-*_]){3,}\s*$/gm, " ")
    // Inline bold, italic, strike, code
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    // Collapse whitespace
    .replace(/\s+/g, " ")
    .trim();
}

