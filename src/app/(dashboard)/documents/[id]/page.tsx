"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, Paperclip, Download, GitCompare, StickyNote, Link2, RotateCcw, DollarSign, Trash2, RefreshCw, Archive, LayoutDashboard, HardDrive, ExternalLink } from "lucide-react";
import {
  getDocument, approveDocument, rejectDocument, requestRevision, submitDocument, resubmitDocument,
  getNotes, addNote, updateNote, pinNote, getVersions, getDiff, addReference, removeReference,
  submitFundsVerification, reverseDocument, getPdfDownloadUrl, archivePdf,
  getDocuments, deleteDocument, deleteAttachment, regenerateDocumentSummary, askDocument,
} from "@/lib/endpoints";
import type { DocumentNote, DocumentVersion, DiffResult, DocumentReference, ReferenceType, FundsVerdict } from "@/lib/endpoints";
import { useAuth } from "@/lib/auth-context";
import type { PTrailDocument } from "@/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AiChat } from "@/components/ui/ai-chat";
import { DrivePickerDialog } from "@/components/workflow/drive-picker-dialog";
import { GoogleDriveIcon } from "@/components/illustrations";
import { toast } from "sonner";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-lg border bg-background p-6 shadow-lg space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full rounded-md border bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

// ─── Action Dialog ────────────────────────────────────────────────────────────

function ActionDialog({ title, placeholder, required, roles, onConfirm, onClose }: {
  title: string; placeholder: string; required: boolean;
  roles?: { id: number; name: string }[];
  onConfirm: (text: string, roleId?: number) => void; onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    roles && roles.length > 0 ? String(roles[0].id) : ""
  );

  return (
    <Modal title={title} onClose={onClose}>
      {roles && roles.length > 1 && (
        <div className="space-y-1 mb-3">
          <label className="text-xs font-semibold text-foreground">Actioning as Role:</label>
          <select
            className={inputCls}
            value={selectedRoleId}
            onChange={(e) => setSelectedRoleId(e.target.value)}
          >
            {roles.map((r) => (
              <option key={r.id} value={String(r.id)}>
                {r.name}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted-foreground">
            You hold multiple roles that qualify for this step. Select which role you are acting as.
          </p>
        </div>
      )}
      <textarea className={`${inputCls} resize-none`} rows={4} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          size="sm"
          disabled={required && !text.trim()}
          onClick={() => onConfirm(text, selectedRoleId ? Number(selectedRoleId) : undefined)}
        >
          Confirm
        </Button>
      </div>
    </Modal>
  );
}

// ─── Funds Verification Form ──────────────────────────────────────────────────

function FundsVerificationForm({ docId, onDone }: { docId: number; onDone: (doc: PTrailDocument) => void }) {
  const [form, setForm] = useState({ budget_line: "", available_amount: "", requested_amount: "", verdict: "funds_available" as FundsVerdict, comments: "" });
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!form.budget_line || !form.available_amount || !form.requested_amount) {
      toast.error("Fill all required fields."); return;
    }
    setSaving(true);
    try {
      const updated = await submitFundsVerification(docId, {
        budget_line: form.budget_line,
        available_amount: parseFloat(form.available_amount),
        requested_amount: parseFloat(form.requested_amount),
        verdict: form.verdict,
        comments: form.comments || undefined,
      });
      toast.success("Funds verification submitted.");
      onDone(updated);
    } catch { toast.error("Submission failed."); }
    finally { setSaving(false); }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm flex items-center gap-2"><DollarSign className="h-4 w-4" />Funds Verification</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Field label="Budget Line *">
          <input className={inputCls} value={form.budget_line} onChange={(e) => setForm(f => ({ ...f, budget_line: e.target.value }))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Available Amount *">
            <input type="number" className={inputCls} value={form.available_amount} onChange={(e) => setForm(f => ({ ...f, available_amount: e.target.value }))} />
          </Field>
          <Field label="Requested Amount *">
            <input type="number" className={inputCls} value={form.requested_amount} onChange={(e) => setForm(f => ({ ...f, requested_amount: e.target.value }))} />
          </Field>
        </div>
        <Field label="Verdict">
          <select className={inputCls} value={form.verdict} onChange={(e) => setForm(f => ({ ...f, verdict: e.target.value as FundsVerdict }))}>
            <option value="funds_available">Funds Available</option>
            <option value="funds_unavailable">Funds Unavailable</option>
            <option value="partial_funds">Partial Funds</option>
          </select>
        </Field>
        <Field label="Comments">
          <textarea className={`${inputCls} resize-none`} rows={2} value={form.comments} onChange={(e) => setForm(f => ({ ...f, comments: e.target.value }))} />
        </Field>
        <Button size="sm" onClick={submit} disabled={saving}>{saving ? "Submitting…" : "Submit Verification"}</Button>
      </CardContent>
    </Card>
  );
}

// ─── Notes Panel ─────────────────────────────────────────────────────────────

function NotesPanel({ docId, currentUserId }: { docId: number; currentUserId?: number }) {
  const [notes, setNotes] = useState<DocumentNote[]>([]);
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editBody, setEditBody] = useState("");

  const load = useCallback(() => {
    getNotes(docId).then(setNotes).catch(() => {});
  }, [docId]);

  useEffect(() => { load(); }, [load]);

  async function submit() {
    if (!body.trim()) return;
    setSaving(true);
    try {
      const note = await addNote(docId, { body, visibility });
      setNotes(n => [note, ...n]);
      setBody("");
    } catch { toast.error("Failed to add note."); }
    finally { setSaving(false); }
  }

  async function togglePin(noteId: number) {
    try {
      const updated = await pinNote(docId, noteId);
      setNotes(n => n.map(x => x.id === noteId ? updated : x));
    } catch { toast.error("Failed to pin note."); }
  }

  async function submitEdit(noteId: number) {
    try {
      const updated = await updateNote(docId, noteId, editBody);
      setNotes(n => n.map(x => x.id === noteId ? updated : x));
      setEditingId(null);
    } catch { toast.error("Failed to update note."); }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm flex items-center gap-2"><StickyNote className="h-4 w-4" />Notes</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Add a note…" value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="flex items-center gap-2">
            <select className="rounded-md border bg-transparent px-2 py-1 text-xs focus:outline-none" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="all">All</option>
              <option value="approvers_only">Approvers Only</option>
              <option value="admin_only">Admin Only</option>
            </select>
            <Button size="sm" onClick={submit} disabled={saving || !body.trim()}>Add</Button>
          </div>
        </div>
        {notes.length === 0 ? (
          <p className="text-xs text-muted-foreground">No notes yet.</p>
        ) : (
          <ul className="space-y-2">
            {notes.map(note => (
              <li key={note.id} className="rounded-md border p-2 text-xs space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="whitespace-pre-wrap flex-1">{note.body}</p>
                  <div className="flex gap-1 shrink-0">
                    {note.user.id === currentUserId && note.editable_until && new Date(note.editable_until) > new Date() && (
                      <button onClick={() => { setEditingId(note.id); setEditBody(note.body); }} className="text-muted-foreground hover:text-foreground">✏️</button>
                    )}
                    <button onClick={() => togglePin(note.id)} className={note.is_pinned ? "text-amber-500" : "text-muted-foreground"} title="Pin">📌</button>
                  </div>
                </div>
                {editingId === note.id && (
                  <div className="space-y-1 mt-1">
                    <textarea className={`${inputCls} resize-none`} rows={2} value={editBody} onChange={(e) => setEditBody(e.target.value)} />
                    <div className="flex gap-1">
                      <Button size="sm" onClick={() => submitEdit(note.id)}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </div>
                )}
                <p className="text-muted-foreground">{note.user.name} · <span className="capitalize">{note.visibility}</span> · {new Date(note.created_at).toLocaleDateString()}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Version History + Diff ───────────────────────────────────────────────────

function VersionsPanel({ docId }: { docId: number }) {
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [diff, setDiff] = useState<DiffResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getVersions(docId).then(setVersions).catch(() => {});
  }, [docId]);

  function toggleSelect(vn: number) {
    setSelected(prev => {
      if (prev.includes(vn)) return prev.filter(x => x !== vn);
      if (prev.length >= 2) return [prev[1], vn];
      return [...prev, vn];
    });
    setDiff(null);
  }

  async function viewDiff() {
    if (selected.length !== 2) return;
    setLoading(true);
    try {
      const [from, to] = selected.slice().sort((a, b) => a - b);
      const result = await getDiff(docId, from, to);
      setDiff(result);
    } catch { toast.error("Failed to load diff."); }
    finally { setLoading(false); }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm flex items-center gap-2"><GitCompare className="h-4 w-4" />Version History</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {versions.length === 0 ? (
          <p className="text-xs text-muted-foreground">No versions.</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">Select 2 versions to compare.</p>
            <ul className="space-y-1">
              {versions.map(v => (
                <li key={v.id} className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs cursor-pointer ${selected.includes(v.version_number) ? "border-primary bg-primary/5" : ""}`} onClick={() => toggleSelect(v.version_number)}>
                  <span className="font-mono font-medium">v{v.version_number}</span>
                  <span className="text-muted-foreground flex-1 truncate">{v.change_summary ?? "—"}</span>
                  <span className="text-muted-foreground shrink-0">{v.created_by?.name ?? "—"}</span>
                  <span className="text-muted-foreground shrink-0">{new Date(v.created_at).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
            {selected.length === 2 && (
              <Button size="sm" variant="outline" onClick={viewDiff} disabled={loading}>
                {loading ? "Loading…" : `Compare v${Math.min(...selected)} → v${Math.max(...selected)}`}
              </Button>
            )}
            {diff && (
              <div className="rounded-md border bg-muted/30 p-3 text-xs font-mono whitespace-pre-wrap overflow-x-auto max-h-64">
                <div dangerouslySetInnerHTML={{ __html: diff.diff }} />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── References Panel ─────────────────────────────────────────────────────────

function ReferencesPanel({ docId, initial }: { docId: number; initial: PTrailDocument["references"] }) {
  const [refs, setRefs] = useState(initial ?? []);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<{ id: number; reference_no: string; title: string }[]>([]);
  const [note, setNote] = useState("");
  const [refType, setRefType] = useState<ReferenceType>("related");
  const [searching, setSearching] = useState(false);

  async function doSearch() {
    if (!search.trim()) return;
    setSearching(true);
    try {
      const res = await getDocuments({ search });
      setResults(res.data.map(d => ({ id: d.id, reference_no: d.reference_no, title: d.title })));
    } catch { toast.error("Search failed."); }
    finally { setSearching(false); }
  }

  async function addRef(refDocId: number) {
    try {
      const created = await addReference(docId, { referenced_document_id: refDocId, reference_type: refType, note: note || undefined }) as DocumentReference;
      setRefs(r => [...r, { id: created.id, referenced_document: created.referenced_document, note: created.note ?? null }]);
      setResults([]); setSearch(""); setNote("");
      toast.success("Reference added.");
    } catch { toast.error("Failed to add reference."); }
  }

  async function removeRef(refId: number) {
    try {
      await removeReference(docId, refId);
      setRefs(r => r.filter(x => x.id !== refId));
    } catch { toast.error("Failed to remove reference."); }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Link2 className="h-4 w-4" />References</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {refs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No references.</p>
        ) : (
          <ul className="space-y-1">
            {refs.map(r => (
              <li key={r.id} className="flex items-center gap-2 text-xs">
                <span className="font-mono text-muted-foreground">{r.referenced_document.reference_no}</span>
                <span className="flex-1 truncate">{r.referenced_document.title}</span>
                <StatusBadge status={r.referenced_document.status} />
                <button onClick={() => removeRef(r.id)} className="text-destructive hover:underline shrink-0">Remove</button>
              </li>
            ))}
          </ul>
        )}
        <Separator />
        <div className="space-y-2">
          <div className="flex gap-2">
            <input className={`${inputCls} flex-1`} placeholder="Search by title or ref…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doSearch()} />
            <Button size="sm" variant="outline" onClick={doSearch} disabled={searching}>Search</Button>
          </div>
          {results.length > 0 && (
            <>
              <div className="flex gap-2">
            <select className="rounded-md border bg-transparent px-2 py-1 text-xs focus:outline-none" value={refType} onChange={(e) => setRefType(e.target.value as ReferenceType)}>
              <option value="related">Related</option>
              <option value="follow_up">Follow-up</option>
              <option value="implements">Implements</option>
              <option value="supersedes">Supersedes</option>
              <option value="responds_to">Responds To</option>
            </select>
            <input className={`${inputCls} flex-1`} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
              <ul className="space-y-1 max-h-32 overflow-y-auto">
                {results.map(r => (
                  <li key={r.id} className="flex items-center gap-2 text-xs rounded border px-2 py-1">
                    <span className="font-mono text-muted-foreground">{r.reference_no}</span>
                    <span className="flex-1 truncate">{r.title}</span>
                    <button onClick={() => addRef(r.id)} className="text-primary hover:underline shrink-0">Add</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type DialogType = "approve" | "reject" | "revision" | "reverse" | null;

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [doc, setDoc] = useState<PTrailDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [dialog, setDialog] = useState<DialogType>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);

  useEffect(() => {
    getDocument(Number(id))
      .then(setDoc)
      .catch(() => toast.error("Failed to load document."))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAction(type: DialogType, text: string, roleId?: number) {
    if (!doc) return;
    setActing(true); setDialog(null);
    try {
      let updated: PTrailDocument;
      if (type === "approve") updated = await approveDocument(doc.id, text || undefined, roleId);
      else if (type === "reject") updated = await rejectDocument(doc.id, text, roleId);
      else if (type === "reverse") updated = await reverseDocument(doc.id, { reason: text, reversal_type: "send_back" });
      else updated = await requestRevision(doc.id, text, roleId);
      setDoc(updated);
      toast.success("Action recorded.");
    } catch { toast.error("Action failed. Please try again."); }
    finally { setActing(false); }
  }

  async function handleResubmit() {
    if (!doc) return;
    setActing(true);
    try { const updated = await resubmitDocument(doc.id); setDoc(updated); toast.success("Document resubmitted."); }
    catch { toast.error("Resubmit failed."); }
    finally { setActing(false); }
  }

  async function handleDeleteDoc() {
    if (!doc || !confirm("Delete this draft? This cannot be undone.")) return;
    try { await deleteDocument(doc.id); toast.success("Document deleted."); router.push("/documents"); }
    catch { toast.error("Delete failed."); }
  }

  async function handleDeleteAttachment(attId: number) {
    if (!doc || !confirm("Remove this attachment?")) return;
    try {
      await deleteAttachment(doc.id, attId);
      setDoc(d => d ? { ...d, attachments: d.attachments?.filter(a => a.id !== attId) } : d);
      toast.success("Attachment removed.");
    } catch { toast.error("Failed to remove attachment."); }
  }

  async function handleRegenerateSummary() {
    if (!doc) return;
    setSummaryLoading(true);
    try {
      const res = await regenerateDocumentSummary(doc.id);
      setDoc(d => d ? { ...d, ai_summary: res.summary } : d);
      toast.success("Summary regenerated.");
    } catch { toast.error("Failed to regenerate summary."); }
    finally { setSummaryLoading(false); }
  }

  async function handleArchivePdf() {
    if (!doc) return;
    try { await archivePdf(doc.id); toast.success("PDF archived."); }
    catch { toast.error("Archive failed."); }
  }

  async function handleSubmit() {
    if (!doc) return;
    setActing(true);
    try { const updated = await submitDocument(doc.id); setDoc(updated); toast.success("Document submitted."); }
    catch { toast.error("Submission failed."); }
    finally { setActing(false); }
  }

  const userRolesList = [
    ...(user?.role ? [{ id: user.role.id, name: user.role.name, slug: user.role.slug }] : []),
    ...(user?.roles?.map((r) => ({ id: r.id, name: r.name, slug: r.slug })) ?? []),
  ];
  const distinctUserRoles = Array.from(new Map(userRolesList.map((r) => [r.id, r])).values());
  const userRoleIds = distinctUserRoles.map((r) => r.id);

  const currentStepRoleId = (doc?.current_step as any)?.role?.id ?? (doc?.current_step as any)?.assigned_role_id;
  const isCurrentStepRole = currentStepRoleId != null && userRoleIds.includes(currentStepRoleId);
  const isSuperAdmin = distinctUserRoles.some((r) => r.slug === "super_admin");
  const hasFinanceRole = distinctUserRoles.some((r) => r.slug === "finance");

  const qualifyingRoles = currentStepRoleId != null
    ? distinctUserRoles.filter((r) => r.id === currentStepRoleId)
    : distinctUserRoles;

  const isCreator = doc?.creator?.id === user?.id;
  const isFundsStep =
    doc?.current_step?.step_type === "funds_verification" ||
    doc?.current_step?.step_type === "funds_check";

  const canSubmit = isCreator && doc?.status === "draft";
  const canResubmit = isCreator && doc?.status === "awaiting_revision";
  const canApprove = isCurrentStepRole && doc?.status === "pending" && !isFundsStep;
  const canReject = isCurrentStepRole && doc?.status === "pending";
  const canRequestRevision = isCurrentStepRole && doc?.status === "pending";
  const canReverse = isSuperAdmin && (doc?.status === "approved" || doc?.status === "rejected");
  const canVerifyFunds = (isCurrentStepRole || hasFinanceRole) && isFundsStep && doc?.status === "pending";
  const canDelete = isCreator && doc?.status === "draft";
  const canArchivePdf = doc?.status === "approved";

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!doc) return <div className="text-sm text-muted-foreground">Document not found.</div>;

  const dialogConfig: Record<NonNullable<DialogType>, { title: string; placeholder: string; required: boolean }> = {
    approve: { title: "Approve Document", placeholder: "Optional comment…", required: false },
    reject: { title: "Reject Document", placeholder: "Reason for rejection (required)…", required: true },
    revision: { title: "Request Revision", placeholder: "Instructions for revision (required)…", required: true },
    reverse: { title: "Reverse Approval", placeholder: "Reason for reversal (required)…", required: true },
  };

  return (
    <>
      {dialog && (
        <ActionDialog
          {...dialogConfig[dialog]}
          roles={qualifyingRoles.length > 0 ? qualifyingRoles : distinctUserRoles}
          onConfirm={(text, roleId) => handleAction(dialog, text, roleId)}
          onClose={() => setDialog(null)}
        />
      )}

      {doc && (
        <DrivePickerDialog
          documentId={doc.id}
          open={drivePickerOpen}
          onClose={() => setDrivePickerOpen(false)}
          onAttached={() => getDocument(Number(id)).then(setDoc)}
        />
      )}

      <div className="space-y-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/documents" className="hover:text-foreground transition-colors font-medium">
            Documents Registry
          </Link>
          <span className="text-muted-foreground/60">/</span>
          <span className="font-mono text-foreground font-semibold">{doc.reference_no}</span>
        </nav>

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">{doc.reference_no}</span>
                <StatusBadge status={doc.status} />
              </div>
              <h1 className="text-lg font-semibold">{doc.title}</h1>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 gap-1.5 font-medium shadow-2xs"
              onClick={() => router.push(`/documents?doc=${doc.id}`)}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Open in Workspace
            </Button>
            {/* PDF Download */}
            <a href={getPdfDownloadUrl(doc.id)} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline"><Download className="h-3.5 w-3.5 mr-1" />PDF</Button>
            </a>
            {canSubmit && <Button size="sm" onClick={handleSubmit} disabled={acting}>Submit</Button>}
            {canResubmit && <Button size="sm" onClick={handleResubmit} disabled={acting}>Resubmit</Button>}
            {canArchivePdf && <Button size="sm" variant="outline" onClick={handleArchivePdf}><Archive className="h-3.5 w-3.5 mr-1" />Archive PDF</Button>}
            {canApprove && <Button size="sm" onClick={() => setDialog("approve")} disabled={acting}>Approve</Button>}
            {canRequestRevision && <Button size="sm" variant="outline" onClick={() => setDialog("revision")} disabled={acting}>Request Revision</Button>}
            {canReject && <Button size="sm" variant="destructive" onClick={() => setDialog("reject")} disabled={acting}>Reject</Button>}
            {canReverse && <Button size="sm" variant="destructive" onClick={() => setDialog("reverse")} disabled={acting}><RotateCcw className="h-3.5 w-3.5 mr-1" />Reverse</Button>}
            {canDelete && <Button size="sm" variant="destructive" onClick={handleDeleteDoc} disabled={acting}><Trash2 className="h-3.5 w-3.5 mr-1" />Delete</Button>}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left: metadata + body + funds + versions */}
          <div className="space-y-6 lg:col-span-2">
            {/* Metadata */}
            <Card>
              <CardHeader><CardTitle className="text-sm">Details</CardTitle></CardHeader>
              <CardContent>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div><dt className="text-muted-foreground">Type</dt><dd className="capitalize">{doc.type.replace(/_/g, " ")}</dd></div>
                  <div><dt className="text-muted-foreground">Department</dt><dd>{doc.department?.name ?? "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Created by</dt><dd>{doc.creator?.name ?? "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Created</dt><dd>{new Date(doc.created_at).toLocaleDateString()}</dd></div>
                  <div><dt className="text-muted-foreground">Workflow</dt><dd>{doc.workflow?.name ?? "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Current Step</dt><dd>{doc.current_step?.name ?? "—"}</dd></div>
                  {doc.current_step?.role && <div><dt className="text-muted-foreground">Assigned to</dt><dd>{doc.current_step.role.name}</dd></div>}
                </dl>
              </CardContent>
            </Card>

            {/* AI Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  AI Summary
                  <button onClick={handleRegenerateSummary} disabled={summaryLoading} className="ml-auto text-muted-foreground hover:text-foreground" title="Regenerate">
                    <RefreshCw className={`h-3.5 w-3.5 ${summaryLoading ? "animate-spin" : ""}`} />
                  </button>
                </CardTitle>
              </CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">{doc.ai_summary ?? "No summary yet. Click refresh to generate."}</p></CardContent>
            </Card>

            {/* Document Body */}
            {doc.latest_version?.body && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4" />Content
                    <span className="ml-auto text-xs font-normal text-muted-foreground">v{doc.latest_version.version_number}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none text-sm whitespace-pre-wrap">{doc.latest_version.body}</div>
                </CardContent>
              </Card>
            )}

            {/* Document AI Assistant */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ask about this document</CardTitle>
              </CardHeader>
              <CardContent>
                <AiChat
                  key={doc.id}
                  onAsk={(question, history) => askDocument(doc.id, question, history)}
                  placeholder="Ask about approvals, notes, attachments, or the document content."
                  className="h-[420px]"
                />
              </CardContent>
            </Card>

            {/* Funds Verification */}
            {canVerifyFunds && <FundsVerificationForm docId={doc.id} onDone={setDoc} />}

            {/* Version History */}
            <VersionsPanel docId={doc.id} />

            {/* References */}
            <ReferencesPanel docId={doc.id} initial={doc.references} />
          </div>

          {/* Right: approvals + attachments + notes */}
          <div className="space-y-6">
            {/* Approval History */}
            <Card>
              <CardHeader><CardTitle className="text-sm">Approval History</CardTitle></CardHeader>
              <CardContent>
                {!doc.approvals?.length ? (
                  <p className="text-xs text-muted-foreground">No actions yet.</p>
                ) : (
                  <ol className="space-y-3">
                    {doc.approvals.map((approval, i) => (
                      <li key={approval.id}>
                        {i > 0 && <Separator className="mb-3" />}
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium">{approval.user.name}</p>
                            <p className="text-xs text-muted-foreground">{approval.step.name}</p>
                            {approval.comment && <p className="text-xs text-muted-foreground italic">"{approval.comment}"</p>}
                          </div>
                          <div className="shrink-0 text-right">
                            <StatusBadge status={approval.action} />
                            <p className="mt-1 text-xs text-muted-foreground">{new Date(approval.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                        {approval.is_void && <p className="mt-1 text-xs text-destructive">Voided: {approval.void_reason}</p>}
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  Attachments
                  {doc.attachments && doc.attachments.length > 0 && (
                    <span className="text-xs text-muted-foreground font-normal">
                      ({doc.attachments.length})
                    </span>
                  )}
                </CardTitle>

                {(isCreator || doc.status === "pending") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDrivePickerOpen(true)}
                    className="text-xs h-7 gap-1.5 text-foreground hover:bg-muted/80 border-border/80 shadow-xs"
                  >
                    <GoogleDriveIcon className="h-3.5 w-3.5 shrink-0" />
                    Attach from Drive
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {!doc.attachments || doc.attachments.length === 0 ? (
                  <div className="py-4 text-center text-xs text-muted-foreground">
                    No attachments uploaded.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {doc.attachments.map((att) => {
                      const isDrive =
                        att.source === "google_drive" ||
                        (att as any).source === "google_drive" ||
                        att.file_name?.includes("drive") ||
                        Boolean((att as any).external_url);

                      return (
                        <li
                          key={att.id}
                          className="flex items-center gap-2 text-xs text-muted-foreground p-2 rounded-md hover:bg-muted/40 transition-colors"
                        >
                          {isDrive ? (
                            <GoogleDriveIcon className="h-4 w-4 shrink-0" />
                          ) : (
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          )}

                          <span className="truncate font-medium text-foreground">
                            {att.file_name}
                          </span>

                          {isDrive && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 bg-muted/60 text-foreground border-border shrink-0 gap-1 inline-flex items-center"
                            >
                              <GoogleDriveIcon className="h-2.5 w-2.5 shrink-0" />
                              Google Drive
                            </Badge>
                          )}

                          <span className="shrink-0 text-[11px]">
                            {(att.file_size / 1024).toFixed(0)} KB
                          </span>

                          <div className="ml-auto flex items-center gap-2 shrink-0">
                            {(att as any).external_url && (
                              <a
                                href={(att as any).external_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-0.5 text-[11px]"
                              >
                                View <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDeleteAttachment(att.id)}
                                className="text-destructive hover:underline text-[11px]"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Notes */}
            <NotesPanel docId={doc.id} currentUserId={user?.id} />
          </div>
        </div>
      </div>
    </>
  );
}
