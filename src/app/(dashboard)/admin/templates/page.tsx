"use client";

import { useEffect, useState } from "react";
import { PlusIcon, Trash2, Pencil, ToggleLeft, ToggleRight, FileText } from "lucide-react";
import {
  getTemplates, createTemplate, updateTemplate, deleteTemplate,
  getWorkflows, type DocumentTemplate,
} from "@/lib/endpoints";
import type { Workflow } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { TemplateEditor } from "@/components/ui/template-editor";
import { toast } from "sonner";

interface TemplateForm {
  name: string;
  description: string;
  html_layout: string;
  workflow_id: string | null;
  placeholder_fields: string;
  required_attachments: string;
}

const emptyForm: TemplateForm = {
  name: "", description: "", html_layout: "<p></p>",
  workflow_id: null, placeholder_fields: "", required_attachments: "",
};

function parseCSV(val: string): string[] {
  return val.split(",").map((s) => s.trim()).filter(Boolean);
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [workflows, setWorkflows] = useState<(Workflow & { steps_count: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentTemplate | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try { setTemplates(await getTemplates()); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    getWorkflows().then(setWorkflows);
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setEditorOpen(true);
  }

  function openEdit(t: DocumentTemplate) {
    setEditing(t);
    setForm({
      name: t.name,
      description: t.description ?? "",
      html_layout: t.html_layout,
      workflow_id: t.workflow_id ? String(t.workflow_id) : null,
      placeholder_fields: (t.placeholder_fields ?? []).join(", "),
      required_attachments: (t.required_attachments ?? []).join(", "),
    });
    setEditorOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { toast.error("Template name is required."); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description || undefined,
        html_layout: form.html_layout,
        workflow_id: form.workflow_id ? Number(form.workflow_id) : null,
        placeholder_fields: parseCSV(form.placeholder_fields),
        required_attachments: parseCSV(form.required_attachments),
      };
      if (editing) {
        await updateTemplate(editing.id, payload);
        toast.success("Template updated.");
      } else {
        await createTemplate(payload);
        toast.success("Template created.");
      }
      setEditorOpen(false);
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
      toast.error("Failed to update template.");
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
      toast.error("Cannot delete — template has existing documents.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {/* Full-screen editor dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="flex h-[95vh] max-w-[95vw] flex-col gap-0 p-0">
          <DialogHeader className="flex-row items-center justify-between border-b px-5 py-3">
            <DialogTitle className="text-base">
              {editing ? `Edit — ${editing.name}` : "New Template"}
            </DialogTitle>
            {/* Meta fields inline in header */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="tpl-name" className="text-xs text-muted-foreground whitespace-nowrap">Name</Label>
                <Input
                  id="tpl-name"
                  className="h-7 w-48 text-xs"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Template name"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Label htmlFor="tpl-workflow" className="text-xs text-muted-foreground whitespace-nowrap">Workflow</Label>
                <Select
                  value={form.workflow_id || "none"}
                  onValueChange={(v) => setForm((f) => ({ ...f, workflow_id: v === "none" ? null : v }))}
                >
                  <SelectTrigger id="tpl-workflow" className="h-7 w-44 text-xs">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No workflow</SelectItem>
                    {workflows.map((w) => (
                      <SelectItem key={w.id} value={String(w.id)}>{w.name} (v{w.version})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-1.5">
                <Label htmlFor="tpl-fields" className="text-xs text-muted-foreground whitespace-nowrap">Placeholders</Label>
                <Input
                  id="tpl-fields"
                  className="h-7 w-44 text-xs"
                  value={form.placeholder_fields}
                  onChange={(e) => setForm((f) => ({ ...f, placeholder_fields: e.target.value }))}
                  placeholder="field1, field2"
                />
              </div>
              <Button size="sm" onClick={handleSave} disabled={saving || !form.name.trim()}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create template"}
              </Button>
            </div>
          </DialogHeader>

          {/* Editor fills remaining height */}
          <div className="flex-1 overflow-hidden">
            <TemplateEditor
              value={form.html_layout}
              onChange={(html) => setForm((f) => ({ ...f, html_layout: html }))}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Template</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <strong>{deleteTarget?.name}</strong>? Templates with existing documents cannot be deleted.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Page */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">Templates</h1>
            <p className="text-sm text-muted-foreground">Design document templates for your organisation.</p>
          </div>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="mr-1.5 h-4 w-4" /> New Template
          </Button>
        </div>

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Workflow</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !templates.length ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <FileText className="h-8 w-8 opacity-30" />
                      <p className="text-sm">No templates yet.</p>
                      <Button size="sm" variant="outline" onClick={openCreate}>Create your first template</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                templates.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                      {t.description ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{t.workflow?.name ?? "—"}</TableCell>
                    <TableCell>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs">v{t.version}</code>
                    </TableCell>
                    <TableCell>
                      <Badge variant={t.is_active ? "default" : "secondary"}>
                        {t.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => openEdit(t)}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => handleToggleActive(t)}>
                          {t.is_active
                            ? <><ToggleRight className="h-3.5 w-3.5" /> Deactivate</>
                            : <><ToggleLeft className="h-3.5 w-3.5" /> Activate</>}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => setDeleteTarget(t)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
