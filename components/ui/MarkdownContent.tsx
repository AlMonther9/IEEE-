"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  normalizeMarkdownSoftBreaks,
  sanitizeMarkdownUrl,
} from "@/lib/markdown";

interface MarkdownContentProps {
  content: string | null | undefined;
  fallback?: string;
  tone?: "dark" | "light";
  className?: string;
}

export default function MarkdownContent({
  content,
  fallback,
  tone = "dark",
  className = "",
}: MarkdownContentProps) {
  const trimmed = content?.trim() ?? "";

  if (!trimmed) {
    if (!fallback) return null;
    return (
      <p
        className={`text-sm leading-relaxed sm:text-base ${
          tone === "dark" ? "text-white/60" : "text-[#64748b]"
        } ${className}`}
      >
        {fallback}
      </p>
    );
  }

  const isDark = tone === "dark";
  const normalized = normalizeMarkdownSoftBreaks(trimmed);

  const components: Components = {
    h1: ({ children }) => (
      <h3
        dir="auto"
        className={`mt-5 mb-2.5 border-b pb-1.5 text-lg font-bold tracking-tight first:mt-0 sm:text-xl ${
          isDark
            ? "border-white/12 text-white"
            : "border-[#e2e8f0] text-[#010318]"
        }`}
      >
        {children}
      </h3>
    ),
    h2: ({ children }) => (
      <h3
        dir="auto"
        className={`mt-5 mb-2 border-b pb-1.5 text-base font-bold tracking-tight first:mt-0 sm:text-lg ${
          isDark
            ? "border-white/12 text-white"
            : "border-[#e2e8f0] text-[#010318]"
        }`}
      >
        {children}
      </h3>
    ),
    h3: ({ children }) => (
      <h4
        dir="auto"
        className={`mt-4 mb-1.5 text-sm font-semibold first:mt-0 sm:text-base ${
          isDark ? "text-blue-200" : "text-[#0917a9]"
        }`}
      >
        {children}
      </h4>
    ),
    h4: ({ children }) => (
      <h5
        dir="auto"
        className={`mt-3.5 mb-1 text-sm font-semibold first:mt-0 ${
          isDark ? "text-white/95" : "text-[#010318]"
        }`}
      >
        {children}
      </h5>
    ),
    p: ({ children }) => (
      <p
        dir="auto"
        className={`my-2.5 text-sm leading-relaxed first:mt-0 last:mb-0 sm:text-[15px] sm:leading-7 ${
          isDark ? "text-white/80" : "text-[#334155]"
        }`}
      >
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul
        dir="auto"
        className={`my-3 list-disc space-y-1.5 ps-5 text-sm leading-relaxed sm:text-[15px] ${
          isDark
            ? "text-white/80 marker:text-primary-blue"
            : "text-[#334155] marker:text-[#0917a9]"
        }`}
      >
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol
        dir="auto"
        className={`my-3 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed sm:text-[15px] ${
          isDark
            ? "text-white/80 marker:font-semibold marker:text-primary-yellow"
            : "text-[#334155] marker:font-semibold marker:text-[#0917a9]"
        }`}
      >
        {children}
      </ol>
    ),
    li: ({ children }) => (
      <li dir="auto" className="ps-1 leading-relaxed">
        {children}
      </li>
    ),
    strong: ({ children }) => (
      <strong
        className={`font-semibold ${isDark ? "text-white" : "text-[#010318]"}`}
      >
        {children}
      </strong>
    ),
    em: ({ children }) => (
      <em className={isDark ? "italic text-white/90" : "italic text-[#1e293b]"}>
        {children}
      </em>
    ),
    del: ({ children }) => (
      <del className={isDark ? "text-white/45" : "text-[#94a3b8]"}>
        {children}
      </del>
    ),
    blockquote: ({ children }) => (
      <blockquote
        dir="auto"
        className={`my-3.5 border-l-2 py-2 pl-4 pr-3 text-sm italic ${
          isDark
            ? "border-primary-yellow/80 bg-white/[0.03] text-white/80"
            : "border-[#0917a9] bg-[#f8fafc] text-[#334155]"
        }`}
      >
        {children}
      </blockquote>
    ),
    hr: () => (
      <hr
        className={`my-5 border-0 border-t ${
          isDark ? "border-white/12" : "border-[#e2e8f0]"
        }`}
      />
    ),
    a: ({ href, children }) => {
      const safeHref = sanitizeMarkdownUrl(href ?? "");
      if (!safeHref) {
        return <span>{children}</span>;
      }
      const isExternal = /^https?:\/\//i.test(safeHref);
      return (
        <a
          href={safeHref}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          className={`underline underline-offset-4 transition-colors ${
            isDark
              ? "text-blue-300 decoration-blue-400/55 hover:text-white hover:decoration-white"
              : "text-[#0917a9] decoration-[#0917a9]/40 hover:text-[#071079] hover:decoration-[#071079]"
          }`}
        >
          {children}
        </a>
      );
    },
    code: ({ className: codeClass, children }) => {
      const isBlock = Boolean(codeClass && /language-/.test(codeClass));
      if (isBlock) {
        return (
          <code className="font-mono text-xs leading-relaxed">{children}</code>
        );
      }
      return (
        <code
          className={`rounded px-1.5 py-0.5 font-mono text-[0.86em] ${
            isDark
              ? "border border-white/10 bg-white/[0.07] text-blue-200"
              : "border border-[#e2e8f0] bg-[#f1f5f9] text-[#0917a9]"
          }`}
        >
          {children}
        </code>
      );
    },
    pre: ({ children }) => (
      <pre
        className={`my-3.5 overflow-x-auto rounded-xl border p-3.5 font-mono text-xs leading-relaxed ${
          isDark
            ? "border-white/12 bg-[#020612] text-blue-100"
            : "border-[#e2e8f0] bg-[#0f172a] text-[#e2e8f0]"
        }`}
      >
        {children}
      </pre>
    ),
    table: ({ children }) => (
      <div className="my-4 overflow-x-auto">
        <table
          className={`w-full border-collapse text-left text-xs sm:text-sm ${
            isDark ? "text-white/80" : "text-[#334155]"
          }`}
        >
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead
        className={
          isDark
            ? "border-b border-white/15 bg-white/[0.04] text-white"
            : "border-b border-[#cbd5e1] bg-[#f8fafc] text-[#010318]"
        }
      >
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th className="px-3 py-2 font-semibold">{children}</th>
    ),
    td: ({ children }) => (
      <td
        className={`border-b px-3 py-2 ${
          isDark ? "border-white/8" : "border-[#e2e8f0]"
        }`}
      >
        {children}
      </td>
    ),
    input: ({ type, checked }) => {
      if (type === "checkbox") {
        return (
          <input
            type="checkbox"
            checked={Boolean(checked)}
            readOnly
            aria-hidden="true"
            tabIndex={-1}
            className="me-2 align-middle accent-[#1c4ed8]"
          />
        );
      }
      return null;
    },
  };

  return (
    <div className={`min-w-0 break-words ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={sanitizeMarkdownUrl}
        components={components}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}

