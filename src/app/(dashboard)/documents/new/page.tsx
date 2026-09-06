"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Paperclip, X, ScanLine, Bold, Italic, Underline, List, Heading1 } from "lucide-react";
import {
  InvoiceIcon,
  ContractIcon,
  ComplianceIcon,
  ScannedDocIcon,
  PurchaseOrderIcon,
  OfferLetterIcon,
  GenericDocIcon,
} from "@/components/illustrations";
import {
  getTemplates, getTemplate, createDocument, submitDocument, addAttachment,
  type DocumentTemplate,
} from "@/lib/endpoints";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

// ── Derive a domain icon from template name/type ──────────────────────────────
type DocIconProps = { size?: number; className?: string };
function templateIcon(name: string): React.FC<DocIconProps> {
  const n = name.toLowerCase();
  if (n.includes("invoice") || n.includes("payment") || n.includes("requisition")) return InvoiceIcon;
  if (n.includes("contract") || n.includes("nda") || n.includes("agreement") || n.includes("legal")) return ContractIcon;
  if (n.includes("compliance") || n.includes("audit") || n.includes("iso") || n.includes("regulatory")) return ComplianceIcon;
  if (n.includes("scan") || n.includes("physical") || n.includes("ocr") || n.includes("paper")) return ScannedDocIcon;
  if (n.includes("purchase") || n.includes("order") || n.includes("po")) return PurchaseOrderIcon;
  if (n.includes("offer") || n.includes("letter") || n.includes("hr") || n.includes("employment")) return OfferLetterIcon;
  return GenericDocIcon;
}

// ── Icon color derived from template category ─────────────────────────────────
function templateIconColor(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("invoice") || n.includes("payment") || n.includes("requisition")) return "text-emerald-600 dark:text-emerald-400";
  if (n.includes("contract") || n.includes("nda") || n.includes("agreement")) return "text-indigo-600 dark:text-indigo-400";
  if (n.includes("compliance") || n.includes("audit")) return "text-cyan-600 dark:text-cyan-400";
  if (n.includes("scan") || n.includes("physical")) return "text-orange-600 dark:text-orange-400";
  if (n.includes("purchase") || n.includes("order")) return "text-blue-600 dark:text-blue-400";
  if (n.includes("offer") || n.includes("hr")) return "text-amber-600 dark:text-amber-400";
  return "text-primary";
}

// ─── Step 1: Template Picker ──────────────────────────────────────────────────

function TemplatePicker({
  onSelect,
}: {
  onSelect: (t: DocumentTemplate) => void;
}) {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTemplates()
      .then((all) => setTemplates(all.filter((t) => t.is_active === undefined || Boolean(t.is_active))))
      .catch(() => toast.error("Failed to load templates."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!templates.length) {
    return (
      <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
        No active templates available. Ask your administrator to create one.
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((t) => {
        const Icon = templateIcon(t.name);
        const iconColor = templateIconColor(t.name);
        return (
          <button
            key={t.id}
            onClick={() => onSelect(t)}
            className="group rounded-xl border bg-card p-4 text-left transition-all hover:border-primary hover:bg-accent hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/8 transition-colors group-hover:bg-primary/15 ${iconColor}`}>
                <Icon size={18} />
              </div>
              <div className="min-w-0">
                <p className="font-semibold leading-snug text-foreground">{t.name}</p>
                {t.description && (
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{t.description}</p>
                )}
                {t.workflow && (
                  <Badge variant="secondary" className="mt-2 text-xs">
                    {t.workflow.name}
                  </Badge>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ─── Step 2: Document Form ────────────────────────────────────────────────────

function DocumentForm({
  template,
  onBack,
}: {
  template: DocumentTemplate;
  onBack: () => void;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullTemplate, setFullTemplate] = useState<DocumentTemplate | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load full template to get placeholder_fields
  useEffect(() => {
    getTemplate(template.id)
      .then((t) => {
        setFullTemplate(t);
        // Pre-fill known fields
        const prefill: Record<string, string> = {};
        (t.placeholder_fields ?? []).forEach((field) => {
          if (field === "requester_name" || field === "name") prefill[field] = user?.name ?? "";
          if (field === "department") prefill[field] = user?.department?.name ?? "";
          if (field === "date") prefill[field] = new Date().toISOString().split("T")[0];
          if (field === "staff_id" || field === "employee_id") prefill[field] = String(user?.id ?? "");
        });
        setFieldValues(prefill);
      })
      .catch(() => toast.error("Failed to load template details."));
  }, [template.id, user]);

  function applyFormatting(command: string, value?: string) {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
      setBody(editorRef.current.innerHTML);
    }
  }

  async function save(andSubmit: boolean) {
    if (!title.trim()) { toast.error("Title is required."); return; }
    if (!body.trim()) { toast.error("Document body is required."); return; }

    andSubmit ? setSubmitting(true) : setSaving(true);
    try {
      // 1. Create the document (saves as draft)
      const doc = await createDocument({
        template_id: template.id,
        title: title.trim(),
        body,
        field_values: fieldValues,
      });

      // 2. Upload attachments if any
      if (attachments.length) {
        for (const file of attachments) {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("source", "upload");
          try {
            await addAttachment(doc.id, fd);
          } catch {
            toast.error(`Failed to upload ${file.name} — document saved without it.`);
          }
        }
      }

      // 3. Submit if requested
      if (andSubmit) {
        await submitDocument(doc.id);
        toast.success("Document submitted successfully.");
      } else {
        toast.success("Document saved as draft.");
      }

      router.push(`/documents/${doc.id}`);
    } catch {
      toast.error("Failed to save document. Please try again.");
    } finally {
      setSaving(false);
      setSubmitting(false);
    }
  }

  function handleFiles(files: FileList | null) {
    if (!files) return;
    setAttachments((prev) => [...prev, ...Array.from(files)]);
  }

  const placeholders = fullTemplate?.placeholder_fields ?? [];
  const requiredAttachments = fullTemplate?.required_attachments ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <p className="text-xs text-muted-foreground">Template</p>
          <p className="font-medium">{template.name}</p>
        </div>
        {template.workflow && (
          <Badge variant="secondary" className="ml-auto">
            Workflow: {template.workflow.name}
          </Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main form */}
        <div className="space-y-5 lg:col-span-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label>Document Title <span className="text-destructive">*</span></Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g. Purchase Request — ${new Date().toLocaleDateString()}`}
            />
          </div>

          {/* Placeholder fields */}
          {placeholders.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Document Fields</CardTitle>
                <CardDescription>Fill in the required fields for this template.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  {placeholders.map((field) => (
                    <div key={field} className="space-y-1.5">
                      <Label className="capitalize">{field.replace(/_/g, " ")}</Label>
                      <Input
                        value={fieldValues[field] ?? ""}
                        onChange={(e) =>
                          setFieldValues((v) => ({ ...v, [field]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Body */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Document Body <span className="text-destructive">*</span></Label>
              <div className="flex flex-wrap gap-1">
                <Button type="button" variant="outline" size="icon" onClick={() => applyFormatting("bold")}><Bold className="h-4 w-4" /></Button>
                <Button type="button" variant="outline" size="icon" onClick={() => applyFormatting("italic")}><Italic className="h-4 w-4" /></Button>
                <Button type="button" variant="outline" size="icon" onClick={() => applyFormatting("underline")}><Underline className="h-4 w-4" /></Button>
                <Button type="button" variant="outline" size="icon" onClick={() => applyFormatting("insertUnorderedList")}><List className="h-4 w-4" /></Button>
                <Button type="button" variant="outline" size="icon" onClick={() => applyFormatting("formatBlock", "h2")}><Heading1 className="h-4 w-4" /></Button>
              </div>
            </div>
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              className="min-h-[320px] rounded-md border bg-background px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring"
              onInput={(e) => setBody(e.currentTarget.innerHTML)}
              data-placeholder="Write the full document content here…"
              dangerouslySetInnerHTML={{ __html: body || "<p>Write the full document content here…</p>" }}
            />
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Attachments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Paperclip className="h-4 w-4" />
                Attachments
              </CardTitle>
              {requiredAttachments.length > 0 && (
                <CardDescription>
                  Required: {requiredAttachments.join(", ")}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="mr-2 h-4 w-4" />
                Add Files
              </Button>

              {attachments.length > 0 && (
                <ul className="space-y-1.5">
                  {attachments.map((file, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs">
                      <Paperclip className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate">{file.name}</span>
                      <span className="text-muted-foreground shrink-0">
                        {(file.size / 1024).toFixed(0)}KB
                      </span>
                      <button
                        onClick={() => setAttachments((a) => a.filter((_, j) => j !== i))}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardContent className="pt-4 space-y-2">
              <Button
                className="w-full"
                onClick={() => save(true)}
                disabled={saving || submitting}
              >
                {submitting ? "Submitting…" : "Submit Document"}
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => save(false)}
                disabled={saving || submitting}
              >
                {saving ? "Saving…" : "Save as Draft"}
              </Button>
              <Separator />
              <p className="text-xs text-muted-foreground text-center">
                Drafts can be edited before submission.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NewDocumentPage() {
  const [selected, setSelected] = useState<DocumentTemplate | null>(null);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Link href="/documents">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-semibold">
            {selected ? "New Document" : "Choose a Template"}
          </h1>
          {!selected && (
            <p className="text-sm text-muted-foreground">
              Select a template to start your document.
            </p>
          )}
        </div>
        {!selected && (
          <Link href="/documents/new/scanned">
            <Button variant="outline" size="sm">
              <ScanLine className="mr-1.5 h-4 w-4" />
              Scanned Document
            </Button>
          </Link>
        )}
      </div>

      {selected ? (
        <DocumentForm template={selected} onBack={() => setSelected(null)} />
      ) : (
        <TemplatePicker onSelect={setSelected} />
      )}
    </div>
  );
}
