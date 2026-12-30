"use client";

import { useRef, useState } from "react";
import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  PencilLine,
  Quote,
} from "lucide-react";
import MarkdownContent from "@/components/ui/MarkdownContent";

interface MarkdownEditorProps {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  ariaLabel?: string;
  helperText?: string;
}

type FormatAction =
  | "h2"
  | "h3"
  | "bold"
  | "italic"
  | "ul"
  | "ol"
  | "quote"
  | "link"
  | "hr";

export default function MarkdownEditor({
  id,
  value,
  onChange,
  placeholder = "Write description using headings, bullets, bold text, or links...",
  rows = 6,
  required = false,
  ariaLabel,
  helperText = "Supports Markdown: ## headings, **bold**, *italic*, - bullets, 1. numbered lists, > quotes, and [links](https://...).",
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");

  const applyFormat = (action: FormatAction) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const before = value.slice(0, start);
    const after = value.slice(end);
    const needsLeadingNewline =
      before.length > 0 && !before.endsWith("\n") ? "\n" : "";

    let insert = "";
    let selectStartOffset = 0;
    let selectEndOffset = 0;

    switch (action) {
      case "h2": {
        const text = selected || "Section Heading";
        insert = `${needsLeadingNewline}## ${text}`;
        selectStartOffset = needsLeadingNewline.length + 3;
        selectEndOffset = selectStartOffset + text.length;
        break;
      }
      case "h3": {
        const text = selected || "Subheading";
        insert = `${needsLeadingNewline}### ${text}`;
        selectStartOffset = needsLeadingNewline.length + 4;
        selectEndOffset = selectStartOffset + text.length;
        break;
      }
      case "bold": {
        const text = selected || "bold text";
        insert = `**${text}**`;
        selectStartOffset = 2;
        selectEndOffset = 2 + text.length;
        break;
      }
      case "italic": {
        const text = selected || "italic text";
        insert = `*${text}*`;
        selectStartOffset = 1;
        selectEndOffset = 1 + text.length;
        break;
      }
      case "ul": {
        const lines = (selected || "List item").split("\n");
        const formatted = lines
          .map((line) => (line.trim().startsWith("- ") ? line : `- ${line}`))
          .join("\n");
        insert = `${needsLeadingNewline}${formatted}`;
        selectStartOffset = needsLeadingNewline.length + 2;
        selectEndOffset = insert.length;
        break;
      }
      case "ol": {
        const lines = (selected || "First item").split("\n");
        const formatted = lines
          .map((line, i) =>
            /^\s*\d+\.\s/.test(line) ? line : `${i + 1}. ${line}`
          )
          .join("\n");
        insert = `${needsLeadingNewline}${formatted}`;
        selectStartOffset = needsLeadingNewline.length + 3;
        selectEndOffset = insert.length;
        break;
      }
      case "quote": {
        const lines = (selected || "Highlighted note or quote").split("\n");
        const formatted = lines.map((line) => `> ${line}`).join("\n");
        insert = `${needsLeadingNewline}${formatted}`;
        selectStartOffset = needsLeadingNewline.length + 2;
        selectEndOffset = insert.length;
        break;
      }
      case "link": {
        const text = selected || "Link text";
        insert = `[${text}](https://)`;
        selectStartOffset = text.length + 3;
        selectEndOffset = insert.length - 1;
        break;
      }
      case "hr": {
        const prefix = before.length === 0 ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
        insert = `${prefix}---\n\n`;
        selectStartOffset = insert.length;
        selectEndOffset = insert.length;
        break;
      }
    }

    const nextValue = `${before}${insert}${after}`;
    onChange(nextValue);

    window.requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(
        start + selectStartOffset,
        start + selectEndOffset
      );
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      applyFormat("bold");
    } else if (key === "i") {
      event.preventDefault();
      applyFormat("italic");
    }
  };

  const toolbarButtons: Array<{
    action: FormatAction;
    label: string;
    icon: React.ReactNode;
  }> = [
    { action: "h2", label: "Heading (H2)", icon: <Heading2 className="h-3.5 w-3.5" /> },
    { action: "h3", label: "Subheading (H3)", icon: <Heading3 className="h-3.5 w-3.5" /> },
    { action: "bold", label: "Bold (Ctrl+B)", icon: <Bold className="h-3.5 w-3.5" /> },
    { action: "italic", label: "Italic (Ctrl+I)", icon: <Italic className="h-3.5 w-3.5" /> },
    { action: "ul", label: "Bullet list", icon: <List className="h-3.5 w-3.5" /> },
    { action: "ol", label: "Numbered list", icon: <ListOrdered className="h-3.5 w-3.5" /> },
    { action: "quote", label: "Quote / callout", icon: <Quote className="h-3.5 w-3.5" /> },
    { action: "link", label: "Insert link", icon: <Link2 className="h-3.5 w-3.5" /> },
    { action: "hr", label: "Divider line", icon: <Minus className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="overflow-hidden rounded-[10px] border border-[#e2e8f0] bg-white focus-within:border-[#0917a9]">
      {/* Toolbar + Write/Preview Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
        <div
          className="flex flex-wrap items-center gap-1"
          role="toolbar"
          aria-label="Markdown formatting tools"
        >
          {toolbarButtons.map((btn) => (
            <button
              key={btn.action}
              type="button"
              disabled={mode === "preview"}
              onClick={() => applyFormat(btn.action)}
              title={btn.label}
              aria-label={btn.label}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] text-[#334155] transition-colors hover:bg-[#e7e9fe] hover:text-[#0917a9] disabled:cursor-not-allowed disabled:opacity-35"
            >
              {btn.icon}
            </button>
          ))}
        </div>

        {/* Hairline Write / Preview Tabs */}
        <div className="flex items-center gap-1 border-l border-[#e2e8f0] pl-2.5">
          <button
            type="button"
            onClick={() => setMode("write")}
            className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-2 py-1 text-[12px] font-semibold transition-colors ${
              mode === "write"
                ? "border-[#0917a9] text-[#0917a9]"
                : "border-transparent text-[#64748b] hover:text-[#010318]"
            }`}
          >
            <PencilLine className="h-3 w-3" aria-hidden="true" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-2 py-1 text-[12px] font-semibold transition-colors ${
              mode === "preview"
                ? "border-[#0917a9] text-[#0917a9]"
                : "border-transparent text-[#64748b] hover:text-[#010318]"
            }`}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            Preview
          </button>
        </div>
      </div>

      {/* Editor Body or Live Preview */}
      {mode === "write" ? (
        <textarea
          ref={textareaRef}
          id={id}
          rows={rows}
          required={required}
          aria-label={ariaLabel}
          dir="auto"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="block w-full resize-y border-0 bg-white px-3.5 py-3 text-[13px] leading-relaxed text-[#010318] placeholder:text-[#94a3b8] focus:outline-none"
        />
      ) : (
        <div className="min-h-[140px] bg-white px-4 py-3.5">
          <MarkdownContent
            content={value}
            fallback="Nothing to preview yet. Switch to Write to add formatted text."
            tone="light"
          />
        </div>
      )}

      {/* Subtle Helper Bar */}
      <div className="border-t border-[#f1f5f9] bg-[#f8fafc]/70 px-3 py-1.5 text-[11px] text-[#64748b]">
        {helperText}
      </div>
    </div>
  );
}

