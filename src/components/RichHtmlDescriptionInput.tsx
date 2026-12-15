"use client";

import { useState } from "react";
import { Code, Eye, Bold, Italic, List, Heading2 } from "lucide-react";

export default function RichHtmlDescriptionInput({
  value,
  onChange,
  placeholder = "Describe the course curriculum, learning outcomes, or paste styled HTML...",
  rows = 5,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");

  const insertSnippet = (before: string, after = "") => {
    onChange(`${value}${value && !value.endsWith("\n") ? "\n" : ""}${before}${after}`);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-200">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => insertSnippet("<h2>Section Title</h2>")}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
            title="Insert Heading"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("<strong>Bold text</strong>")}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
            title="Insert Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("<em>Italic text</em>")}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
            title="Insert Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("<ul>\n  <li>Key topic 1</li>\n  <li>Key topic 2</li>\n</ul>")}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
            title="Insert Bullet List"
          >
            <List className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setMode("edit")}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition ${
              mode === "edit" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
            }`}
          >
            <Code className="w-3 h-3" /> HTML / Text
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition ${
              mode === "preview" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
            }`}
          >
            <Eye className="w-3 h-3" /> Preview
          </button>
        </div>
      </div>

      {mode === "edit" ? (
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 text-xs font-mono focus:outline-none focus:bg-white resize-y"
        />
      ) : (
        <div
          className="p-3.5 bg-white text-slate-800 text-xs prose prose-sm max-w-none min-h-[100px]"
          dangerouslySetInnerHTML={{
            __html: value || "<p class='text-slate-400 italic'>Nothing to preview yet.</p>",
          }}
        />
      )}
    </div>
  );
}
