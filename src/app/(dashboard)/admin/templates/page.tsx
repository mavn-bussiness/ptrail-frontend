"use client";

import { useEffect, useState, useMemo } from "react";
import {
  PlusIcon,
  Trash2,
  Pencil,
  FileText,
  Copy,
  Eye,
  EyeOff,
  Sparkles,
  Search,
  LayoutGrid,
  List,
  ArrowLeft,
  CheckCircle2,
  Paperclip,
  ShieldCheck,
  Layers,
  Check,
  X,
} from "lucide-react";
import { EmptySearchIllustration } from "@/components/illustrations";
import {
  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getWorkflows,
  type DocumentTemplate,
} from "@/lib/endpoints";
import type { Workflow } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TemplateEditor } from "@/components/ui/template-editor";
import {
  STARTER_TEMPLATE_PRESETS,
  type TemplatePreset,
} from "@/lib/template-presets";
import { toast } from "sonner";

interface TemplateForm {
  name: string;
  description: string;
  html_layout: string;
  workflow_id: string | null;
  placeholder_fields: string[];
  required_attachments: string[];
  is_active: boolean;
}

const emptyForm: TemplateForm = {
  name: "",
  description: "",
  html_layout: "<h2><strong>DOCUMENT TITLE</strong></h2><p>Begin drafting your standardized template layout here…</p>",
  workflow_id: null,
  placeholder_fields: ["recipient", "sender", "date", "subject"],
  required_attachments: [],
  is_active: true,
};

const SAMPLE_PREVIEW_VALUES: Record<string, string> = {
  recipient: "Dr. Evelyn Vance (Chief Executive Officer)",
  sender: "Marcus Sterling (Director of Operations)",
  department: "Operations & Facilities Management",
  date: new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
  subject: "Quarterly Enterprise Equipment Upgrade & Allocation",
  organization_name: "PTrail Global Network",
  vendor_name: "Apex Logistics & Infrastructure Ltd",
  effective_date: "October 1, 2026",
  start_date: "October 1, 2026",
  completion_date: "September 30, 2027",
  scope_of_work: "Provision of multi-site enterprise cloud infrastructure, maintenance, and 24/7 technical support.",
  currency: "USD",
  contract_value: "185,000.00",
  payment_terms_days: "30",
  jurisdiction: "State of Delaware",
  client_signatory_name: "Dr. Evelyn Vance",
  client_signatory_title: "Chief Executive Officer",
  vendor_signatory_name: "Gregory Thorne",
  vendor_signatory_title: "Managing Director",
  po_reference: "PO-2026-0891",
  issue_date: "September 5, 2026",
  budget_code: "CAPEX-2026-OPS",
  supplier_name: "Dell Technologies Enterprise",
  supplier_contact: "enterprise-support@dell.com",
  item_1_description: "PowerEdge R750 Rack Server (64GB RAM, 2TB SSD)",
  item_1_qty: "4",
  item_1_unit_price: "4,250.00",
  item_1_total: "17,000.00",
  item_2_description: "Enterprise Smart-UPS 3000VA LCD 120V",
  item_2_qty: "2",
  item_2_unit_price: "1,850.00",
  item_2_total: "3,700.00",
  total_requisition_amount: "20,700.00",
  delivery_location: "Main Operations Data Center, Level 2",
  target_delivery_date: "September 25, 2026",
  special_instructions: "Inside delivery required. Notify facility manager 24 hours prior to dispatch.",
  candidate_name: "Alexander Hayes",
  job_title: "Lead Workflow Systems Architect",
  reporting_manager_title: "VP of Engineering",
  annual_salary: "145,000.00",
  annual_leave_days: "25",
  commencement_date: "November 1, 2026",
  probation_period_months: "3",
  acceptance_deadline: "September 20, 2026",
  hr_director_name: "Clara Oswald",
  signatory_name: "Dr. Evelyn Vance",
  signatory_role: "Chief Executive Officer",
};

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [workflows, setWorkflows] = useState<(Workflow & { steps_count: number })[]>([]);
  const [loading, setLoading] = useState(true);

  const [studioOpen, setStudioOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<DocumentTemplate | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [studioTab, setStudioTab] = useState<"details" | "variables" | "attachments">("details");

  const [newVariableInput, setNewVariableInput] = useState("");
  const [newAttachmentInput, setNewAttachmentInput] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [viewLayout, setViewLayout] = useState<"grid" | "table">("grid");

  const [deleteTarget, setDeleteTarget] = useState<DocumentTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await getTemplates();
      setTemplates(data);
    } catch {
      toast.error("Failed to load document templates.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    getWorkflows()
      .then(setWorkflows)
      .catch(() => {});
  }, []);

  function openCreate() {
    setEditingTemplate(null);
    setForm(emptyForm);
    setPreviewMode(false);
    setStudioTab("details");
    setStudioOpen(true);
  }

  function openEdit(t: DocumentTemplate) {
    setEditingTemplate(t);
    setForm({
      name: t.name,
      description: t.description ?? "",
      html_layout: t.html_layout,
      workflow_id: t.workflow_id ? String(t.workflow_id) : null,
      placeholder_fields: t.placeholder_fields ?? [],
      required_attachments: t.required_attachments ?? [],
      is_active: t.is_active ?? true,
    });
    setPreviewMode(false);
    setStudioTab("details");
    setStudioOpen(true);
  }

  function handleDuplicate(t: DocumentTemplate) {
    setEditingTemplate(null);
    setForm({
      name: `${t.name} (Copy)`,
      description: t.description ?? "",
      html_layout: t.html_layout,
      workflow_id: t.workflow_id ? String(t.workflow_id) : null,
      placeholder_fields: t.placeholder_fields ? [...t.placeholder_fields] : [],
      required_attachments: t.required_attachments ? [...t.required_attachments] : [],
      is_active: true,
    });
    setPreviewMode(false);
    setStudioTab("details");
    setStudioOpen(true);
    toast.info(`Cloned layout from "${t.name}". Ready to edit.`);
  }

  function handleApplyPreset(preset: TemplatePreset) {
    setForm((prev) => ({
      ...prev,
      name: prev.name.trim() ? prev.name : preset.name,
      description: prev.description.trim() ? prev.description : preset.description,
      html_layout: preset.html_layout,
      placeholder_fields: Array.from(new Set([...prev.placeholder_fields, ...preset.placeholder_fields])),
      required_attachments: Array.from(new Set([...prev.required_attachments, ...preset.required_attachments])),
    }));
    toast.success(`Loaded preset "${preset.name}".`);
  }

  function handleAddVariable() {
    const raw = newVariableInput.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!raw) return;
    if (form.placeholder_fields.includes(raw)) {
      toast.info(`Variable "{{${raw}}}" already exists.`);
      return;
    }
    setForm((prev) => ({
      ...prev,
      placeholder_fields: [...prev.placeholder_fields, raw],
    }));
    setNewVariableInput("");
  }

  function handleRemoveVariable(varName: string) {
    setForm((prev) => ({
      ...prev,
      placeholder_fields: prev.placeholder_fields.filter((v) => v !== varName),
    }));
  }

  function handleAddAttachment() {
    const raw = newAttachmentInput.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!raw) return;
    if (form.required_attachments.includes(raw)) {
      toast.info(`Attachment requirement "${raw}" already exists.`);
      return;
    }
    setForm((prev) => ({
      ...prev,
      required_attachments: [...prev.required_attachments, raw],
    }));
    setNewAttachmentInput("");
  }

  function handleRemoveAttachment(attName: string) {
    setForm((prev) => ({
      ...prev,
      required_attachments: prev.required_attachments.filter((a) => a !== attName),
    }));
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.error("Template name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        html_layout: form.html_layout,
        workflow_id: form.workflow_id ? Number(form.workflow_id) : null,
        placeholder_fields: form.placeholder_fields,
        required_attachments: form.required_attachments,
        is_active: form.is_active,
      };

      if (editingTemplate) {
        await updateTemplate(editingTemplate.id, payload);
        toast.success(`Updated template "${payload.name}".`);
      } else {
        await createTemplate(payload);
        toast.success(`Created template "${payload.name}".`);
      }
      setStudioOpen(false);
      load();
    } catch {
      toast.error("Failed to save template.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(t: DocumentTemplate) {
    try {
      await updateTemplate(t.id, { is_active: !t.is_active });
      toast.success(t.is_active ? "Template deactivated." : "Template activated.");
      load();
    } catch {
      toast.error("Failed to update template status.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTemplate(deleteTarget.id);
      toast.success("Template deleted.");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Cannot delete template: it has existing documents attached.");
    } finally {
      setDeleting(false);
    }
  }

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const matchSearch =
        searchQuery === "" ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.description || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? t.is_active : !t.is_active);

      return matchSearch && matchStatus;
    });
  }, [templates, searchQuery, statusFilter]);

  const renderedPreviewHtml = useMemo(() => {
    let output = form.html_layout;
    form.placeholder_fields.forEach((field) => {
      const regex = new RegExp(`{{\\s*${field}\\s*}}`, "gi");
      const sample = SAMPLE_PREVIEW_VALUES[field] || `[${field.toUpperCase()}]`;
      output = output.replace(regex, `<span class="bg-primary/10 text-primary font-semibold px-1 rounded">${sample}</span>`);
    });
    return output;
  }, [form.html_layout, form.placeholder_fields]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-background">
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Document Templates
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Design, publish, and standardize official document layouts for your organization.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={openCreate} className="gap-1.5 shadow-xs font-semibold">
              <PlusIcon className="h-4 w-4" />
              <span>New Template</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-muted-foreground font-medium">Total Templates</span>
              <p className="text-xl font-bold text-foreground font-mono mt-0.5">
                {templates.length}
              </p>
            </div>
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <Layers className="h-4 w-4" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-muted-foreground font-medium">Active &amp; Ready</span>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                {templates.filter((t) => t.is_active).length}
              </p>
            </div>
            <div className="h-8 w-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-muted-foreground font-medium">Linked Workflows</span>
              <p className="text-xl font-bold text-primary font-mono mt-0.5">
                {templates.filter((t) => t.workflow_id).length}
              </p>
            </div>
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search templates by name or description…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8.5 w-60 sm:w-80 rounded-md border border-input bg-background pl-8.5 pr-2.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div className="flex items-center gap-0.5 rounded-md border border-border bg-muted/40 p-0.5 text-xs">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  statusFilter === "all"
                    ? "bg-background text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter("active")}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  statusFilter === "active"
                    ? "bg-background text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter("inactive")}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  statusFilter === "inactive"
                    ? "bg-background text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Draft / Inactive
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-md border border-border bg-muted/40 p-0.5">
            <button
              onClick={() => setViewLayout("grid")}
              className={`p-1.5 rounded transition-colors ${
                viewLayout === "grid"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Grid Cards View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewLayout("table")}
              className={`p-1.5 rounded transition-colors ${
                viewLayout === "table"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Table View"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {viewLayout === "grid" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-44 rounded-xl border border-border p-4 space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-6 w-1/2" />
                </div>
              ))
            ) : filteredTemplates.length === 0 ? (
              <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl p-6 text-muted-foreground">
                <EmptySearchIllustration size={140} className="mx-auto mb-3" />
                <h3 className="text-sm font-bold text-foreground">No templates found</h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  Get started by creating a new document template or importing an enterprise starter preset.
                </p>
                <Button onClick={openCreate} size="sm" className="mt-4 gap-1.5 shadow-xs font-semibold">
                  <PlusIcon className="h-3.5 w-3.5" /> New Template
                </Button>
              </div>
            ) : (
              filteredTemplates.map((t) => {
                const linkedWf = workflows.find((w) => w.id === t.workflow_id);
                return (
                  <div
                    key={t.id}
                    className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:shadow-sm transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase tracking-wider ${
                            t.is_active
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {t.is_active ? "Active" : "Draft"}
                        </span>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleDuplicate(t)}
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title="Duplicate Template"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(t)}
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title={t.is_active ? "Deactivate" : "Activate"}
                          >
                            {t.is_active ? (
                              <Eye className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => setDeleteTarget(t)}
                            className="p-1 rounded hover:bg-rose-500/15 text-muted-foreground hover:text-rose-600 transition-colors"
                            title="Delete Template"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {t.name}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1 min-h-[32px]">
                        {t.description || "No description provided."}
                      </p>

                      <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="truncate">
                          {linkedWf ? (
                            <span className="font-medium text-foreground">{linkedWf.name}</span>
                          ) : (
                            <span className="italic text-muted-foreground/80">No workflow attached</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 mt-4 border-t border-border/60 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-muted-foreground font-mono text-[11px]">
                        <span>{(t.placeholder_fields || []).length} vars</span>
                        <span>•</span>
                        <span>{(t.required_attachments || []).length} files</span>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(t)}
                        className="h-7 text-xs gap-1 font-semibold hover:border-primary/50"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit Studio</span>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {viewLayout === "table" && (
          <div className="rounded-xl border border-border overflow-hidden bg-card shadow-2xs">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="font-bold text-xs">Template Name</TableHead>
                  <TableHead className="font-bold text-xs">Description</TableHead>
                  <TableHead className="font-bold text-xs">Approval Workflow</TableHead>
                  <TableHead className="font-bold text-xs">Variables</TableHead>
                  <TableHead className="font-bold text-xs">Status</TableHead>
                  <TableHead className="text-right font-bold text-xs">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filteredTemplates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                      No document templates found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTemplates.map((t) => {
                    const linkedWf = workflows.find((w) => w.id === t.workflow_id);
                    return (
                      <TableRow key={t.id} className="hover:bg-muted/40">
                        <TableCell className="font-semibold text-sm text-foreground">
                          {t.name}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                          {t.description || "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {linkedWf ? (
                            <Badge variant="secondary" className="text-[11px] font-medium">
                              {linkedWf.name}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {(t.placeholder_fields || []).length} fields
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase ${
                              t.is_active
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {t.is_active ? "Active" : "Draft"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs"
                              onClick={() => openEdit(t)}
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-1.5 text-xs text-muted-foreground"
                              onClick={() => handleDuplicate(t)}
                              title="Duplicate"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-1.5 text-xs text-rose-500 hover:text-rose-600"
                              onClick={() => setDeleteTarget(t)}
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {studioOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background animate-in fade-in-0 duration-150">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur-xs shadow-2xs z-20">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setStudioOpen(false)}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Return to Templates List"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Templates</span>
              </button>

              <span className="h-4 w-px bg-border hidden sm:inline" />

              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Untitled Document Template"
                  className="bg-transparent font-bold text-sm sm:text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring px-1.5 py-0.5 rounded max-w-[200px] sm:max-w-xs truncate"
                />

                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase tracking-wider ${
                    form.is_active
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {form.is_active ? "Active" : "Draft"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Select onValueChange={(val) => {
                const preset = STARTER_TEMPLATE_PRESETS.find((p) => p.id === val);
                if (preset) handleApplyPreset(preset);
              }}>
                <SelectTrigger className="h-8 w-36 text-xs bg-muted/40 font-medium">
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-500" />
                  <SelectValue placeholder="Insert Preset" />
                </SelectTrigger>
                <SelectContent align="end" className="w-56">
                  {STARTER_TEMPLATE_PRESETS.map((preset) => (
                    <SelectItem key={preset.id} value={preset.id} className="text-xs">
                      <div>
                        <span className="font-semibold block">{preset.name}</span>
                        <span className="text-[10px] text-muted-foreground block">{preset.category}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <button
                onClick={() => setPreviewMode(!previewMode)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border font-semibold transition-colors ${
                  previewMode
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border"
                }`}
                title="Toggle real-time rendered document preview with sample values"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{previewMode ? "Exit Preview" : "Live Preview"}</span>
              </button>

              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving || !form.name.trim()}
                className="gap-1.5 font-bold shadow-xs h-8"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{saving ? "Saving…" : editingTemplate ? "Save Changes" : "Create Template"}</span>
              </Button>
            </div>
          </header>

          <div className="flex-1 flex min-h-0 overflow-hidden">
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
              {previewMode ? (
                <div className="flex-1 overflow-y-auto bg-muted/30 dark:bg-[#0c0d10] p-6 sm:p-10">
                  <div className="max-w-[820px] min-h-[1050px] mx-auto bg-card rounded-lg border border-border shadow-xl p-10 sm:p-14 space-y-6">
                    <div className="border-b-2 border-primary/40 pb-4 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground font-bold">
                          PTRAIL GOVERNANCE &amp; WORKFLOW REGISTRY
                        </span>
                        <h2 className="text-lg font-bold text-foreground mt-0.5">
                          {form.name || "OFFICIAL TEMPLATE PREVIEW"}
                        </h2>
                      </div>
                      <span className="font-mono text-xs bg-primary/10 text-primary font-bold px-2 py-1 rounded">
                        SAMPLE PREVIEW
                      </span>
                    </div>

                    <div
                      className="prose dark:prose-invert prose-sm max-w-none min-h-[600px]"
                      dangerouslySetInnerHTML={{ __html: renderedPreviewHtml }}
                    />

                    <div className="border-t border-border pt-4 flex items-center justify-between text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-emerald-500" />
                        <span>Cryptographically verified via SHA-256 seal</span>
                      </div>
                      <span className="font-mono">PTrail Immutable Audit Trail</span>
                    </div>
                  </div>
                </div>
              ) : (
                <TemplateEditor
                  value={form.html_layout}
                  onChange={(html) => setForm((f) => ({ ...f, html_layout: html }))}
                  placeholderFields={form.placeholder_fields}
                />
              )}
            </div>

            <aside className="w-80 border-l border-border dark:border-[#202227] bg-card/70 dark:bg-[#121316] flex flex-col min-h-0 shrink-0 shadow-xs text-xs">
              <div className="flex items-center border-b border-border/80 bg-muted/40 p-1">
                <button
                  onClick={() => setStudioTab("details")}
                  className={`flex-1 py-1 text-center font-semibold rounded transition-colors ${
                    studioTab === "details"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Setup
                </button>
                <button
                  onClick={() => setStudioTab("variables")}
                  className={`flex-1 py-1 text-center font-semibold rounded transition-colors ${
                    studioTab === "variables"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Variables ({form.placeholder_fields.length})
                </button>
                <button
                  onClick={() => setStudioTab("attachments")}
                  className={`flex-1 py-1 text-center font-semibold rounded transition-colors ${
                    studioTab === "attachments"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Files ({form.required_attachments.length})
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {studioTab === "details" && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="s-name" className="text-xs font-bold text-foreground">
                        Template Name
                      </Label>
                      <Input
                        id="s-name"
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="e.g. Master Services Agreement"
                        className="h-8 text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="s-desc" className="text-xs font-bold text-foreground">
                        Description &amp; Purpose
                      </Label>
                      <textarea
                        id="s-desc"
                        rows={3}
                        value={form.description}
                        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                        placeholder="Explain when and by whom this template should be used…"
                        className="w-full rounded-md border border-input bg-background p-2 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="s-wf" className="text-xs font-bold text-foreground">
                        Attached Approval Workflow
                      </Label>
                      <Select
                        value={form.workflow_id || "none"}
                        onValueChange={(v) =>
                          setForm((f) => ({ ...f, workflow_id: v === "none" ? null : v }))
                        }
                      >
                        <SelectTrigger id="s-wf" className="h-8 text-xs">
                          <SelectValue placeholder="No workflow attached" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none" className="text-xs">
                            No workflow (Drafts Only)
                          </SelectItem>
                          {workflows.map((w) => (
                            <SelectItem key={w.id} value={String(w.id)} className="text-xs">
                              {w.name} ({w.steps_count} steps)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-[11px] text-muted-foreground">
                        Documents created from this template will automatically follow this verification sequence.
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-border">
                      <Label className="text-xs font-bold text-foreground flex items-center justify-between">
                        <span>Publication Status</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase ${
                            form.is_active
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {form.is_active ? "Active" : "Draft"}
                        </span>
                      </Label>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, is_active: !f.is_active }))}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between ${
                          form.is_active
                            ? "border-emerald-500/40 bg-emerald-500/5 text-foreground"
                            : "border-border bg-muted/40 text-muted-foreground"
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {form.is_active ? "Available in Document New" : "Hidden from users"}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {form.is_active
                              ? "Staff can draft documents using this layout."
                              : "Only admins can edit and view this template."}
                          </p>
                        </div>
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            form.is_active ? "text-emerald-500" : "text-muted-foreground/40"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}

                {studioTab === "variables" && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-foreground text-xs uppercase tracking-wider mb-1">
                        Dynamic Variables
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        Variables defined here appear in the toolbar chips for one-click insertion.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Input
                        value={newVariableInput}
                        onChange={(e) => setNewVariableInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddVariable();
                          }
                        }}
                        placeholder="e.g. effective_date"
                        className="h-8 text-xs font-mono"
                      />
                      <Button size="sm" onClick={handleAddVariable} className="h-8 px-2.5 text-xs shrink-0">
                        Add
                      </Button>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      {form.placeholder_fields.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic py-2">
                          No variables defined yet. Add variables above to enable dynamic placeholders.
                        </p>
                      ) : (
                        form.placeholder_fields.map((field) => (
                          <div
                            key={field}
                            className="flex items-center justify-between gap-1 p-1.5 rounded-md border border-border bg-background dark:bg-[#16171d] text-xs group"
                          >
                            <span className="font-mono text-primary font-bold">
                              {"{{"}
                              {field}
                              {"}}"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveVariable(field)}
                              className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                              title={`Remove {{${field}}}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {studioTab === "attachments" && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-foreground text-xs uppercase tracking-wider mb-1">
                        Mandatory File Attachments
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        List mandatory files that authors must attach prior to initiating sign-off.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Input
                        value={newAttachmentInput}
                        onChange={(e) => setNewAttachmentInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddAttachment();
                          }
                        }}
                        placeholder="e.g. tax_clearance_certificate"
                        className="h-8 text-xs font-mono"
                      />
                      <Button size="sm" onClick={handleAddAttachment} className="h-8 px-2.5 text-xs shrink-0">
                        Add
                      </Button>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      {form.required_attachments.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic py-2">
                          No mandatory attachments required.
                        </p>
                      ) : (
                        form.required_attachments.map((att) => (
                          <div
                            key={att}
                            className="flex items-center justify-between gap-1 p-1.5 rounded-md border border-border bg-background dark:bg-[#16171d] text-xs group"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="font-mono text-foreground truncate">{att}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(att)}
                              className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                              title={`Remove ${att}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Document Template</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? Templates linked
            to existing documents cannot be deleted.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
