"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useCallback } from "react";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3,
  List, ListOrdered, Quote,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Table as TableIcon, Image as ImageIcon, Link as LinkIcon,
  Undo, Redo, Highlighter, Minus, Code,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ onClick, active, disabled, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded text-sm transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        disabled && "pointer-events-none opacity-40"
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-border" />;
}

interface TemplateEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  placeholderFields?: string[];
  onInsertField?: (field: string) => void;
}

export function TemplateEditor({
  value,
  onChange,
  placeholder = "Start building your template…",
  placeholderFields = [],
}: TemplateEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate({ editor }) {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "prose dark:prose-invert prose-sm max-w-none focus:outline-none min-h-[750px] px-10 sm:px-14 py-10",
      },
    },
  });

  // Sync external value changes (e.g. when switching templates)
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== value) {
      editor.commands.setContent(value || "");
    }
  }, [value, editor]);

  const addTable = useCallback(() => {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }, [editor]);

  const addImage = useCallback(() => {
    const url = window.prompt("Image URL");
    if (url) editor?.chain().focus().setImage({ src: url }).run();
  }, [editor]);

  const setLink = useCallback(() => {
    const prev = editor?.getAttributes("link").href ?? "";
    const url = window.prompt("URL", prev);
    if (url === null) return;
    if (url === "") {
      editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
  }, [editor]);

  const insertSignatureBlock = useCallback(() => {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<div style="border: 2px dashed #94a3b8; border-radius: 8px; padding: 14px; margin: 18px 0; background: rgba(148, 163, 184, 0.08);">
          <p style="margin: 0; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; color: #3b82f6;">
            ★ Official Verification Gate &amp; Institutional Stamp
          </p>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #64748b;">
            Signatory: <strong>{{signatory_name}}</strong> | Role: <strong>{{signatory_role}}</strong> | Biometric Seal: <strong>SHA-256 Immutable Audit Log</strong>
          </p>
        </div>`
      )
      .run();
  }, [editor]);

  if (!editor) return null;

  const isInsideTable = editor.isActive("table");

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* ─── Top Main Sticky Formatting Toolbar ────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-card/90 px-3 py-1.5 backdrop-blur-xs shadow-2xs z-10 text-xs">
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            title="Undo (Ctrl+Z)"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
          >
            <Undo className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Redo (Ctrl+Y)"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
          >
            <Redo className="h-3.5 w-3.5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Headings */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            title="Heading 1"
            active={editor.isActive("heading", { level: 1 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <Heading1 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Heading 2"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Heading 3"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="h-3.5 w-3.5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Inline formatting */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            title="Bold (Ctrl+B)"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Italic (Ctrl+I)"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Underline (Ctrl+U)"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Strikethrough"
            active={editor.isActive("strike")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Highlight Text"
            active={editor.isActive("highlight")}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
          >
            <Highlighter className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Inline Code"
            active={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code className="h-3.5 w-3.5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Alignment */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            title="Align left"
            active={editor.isActive({ textAlign: "left" })}
            onClick={() => editor.chain().focus().setTextAlign("left").run()}
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Align center"
            active={editor.isActive({ textAlign: "center" })}
            onClick={() => editor.chain().focus().setTextAlign("center").run()}
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Align right"
            active={editor.isActive({ textAlign: "right" })}
            onClick={() => editor.chain().focus().setTextAlign("right").run()}
          >
            <AlignRight className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Justify"
            active={editor.isActive({ textAlign: "justify" })}
            onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          >
            <AlignJustify className="h-3.5 w-3.5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Lists & Quotes */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            title="Bullet list"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Numbered list"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Blockquote"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Horizontal rule"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="h-3.5 w-3.5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Inserts: Table, Link, Image, Stamp Gate */}
        <div className="flex items-center gap-0.5">
          <ToolbarButton title="Insert table" onClick={addTable}>
            <TableIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Insert link"
            active={editor.isActive("link")}
            onClick={setLink}
          >
            <LinkIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Insert image" onClick={addImage}>
            <ImageIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <button
            type="button"
            onClick={insertSignatureBlock}
            className="flex items-center gap-1 rounded bg-primary/10 hover:bg-primary/20 text-primary px-2 py-1 text-xs font-semibold transition-colors"
            title="Insert Official Signature & Verification Stamp Gate"
          >
            <span>+ Stamp Gate</span>
          </button>
        </div>

        {/* Active Table Tools (Only visible when cursor is inside a table) */}
        {isInsideTable && (
          <div className="flex items-center gap-1 bg-muted/60 rounded px-2 py-0.5 ml-1 border border-border">
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Table:</span>
            <button
              type="button"
              onClick={() => editor.chain().focus().addRowAfter().run()}
              className="px-1.5 py-0.5 text-[11px] rounded hover:bg-background text-foreground"
            >
              + Row
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteRow().run()}
              className="px-1.5 py-0.5 text-[11px] rounded hover:bg-background text-rose-500"
            >
              - Row
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              className="px-1.5 py-0.5 text-[11px] rounded hover:bg-background text-foreground"
            >
              + Col
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteColumn().run()}
              className="px-1.5 py-0.5 text-[11px] rounded hover:bg-background text-rose-500"
            >
              - Col
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteTable().run()}
              className="px-1.5 py-0.5 text-[11px] rounded hover:bg-background text-rose-600 font-semibold"
            >
              Del Table
            </button>
          </div>
        )}
      </div>

      {/* ─── Secondary Interactive Variables / Placeholder Chips Strip ─────── */}
      <div className="flex items-center gap-2 border-b border-border/70 bg-muted/30 dark:bg-[#121316] px-4 py-2 overflow-x-auto text-xs">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
          Variables:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(placeholderFields.length > 0 ? placeholderFields : ["recipient", "sender", "date", "subject"]).map(
            (ph) => {
              const tag = `{{${ph}}}`;
              return (
                <button
                  key={ph}
                  type="button"
                  onClick={() => editor.chain().focus().insertContent(tag).run()}
                  className="flex items-center gap-1 rounded-md bg-background dark:bg-[#181a20] border border-border/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary hover:border-primary/50 hover:bg-primary/5 transition-all shadow-2xs group"
                  title={`Click to insert ${tag} into template`}
                >
                  <span className="text-muted-foreground group-hover:text-primary">+</span>
                  <span>{tag}</span>
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* ─── Page-Like Document Workspace ───────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto bg-muted/20 dark:bg-[#0c0d10] px-4 py-8">
        <div className="mx-auto w-full max-w-[820px] min-h-[1050px] rounded-lg bg-card dark:bg-[#141519] shadow-md border border-border transition-all">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
