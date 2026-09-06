"use client";

import React, { useState } from "react";
import {
  X,
  Minus,
  Check,
  RotateCcw,
  Download,
  FileText,
  Clock,
  ShieldCheck,
  Send,
  MessageSquare,
  ScrollText,
  User,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Paperclip,
  Stamp,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  Hash,
  Share2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useWorkflow } from "./workflow-context";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { getPdfDownloadUrl } from "@/lib/endpoints";

export function DocumentDetailDrawer() {
  const {
    activeDrawerDoc,
    activeWorkspace,
    closeDocumentDrawer,
    minimizeActiveDrawer,
    quickApprove,
    quickReject,
    addComment,
    approveSignoffStep,
  } = useWorkflow();

  const router = useRouter();
  const [activeRightTab, setActiveRightTab] = useState<"audit" | "discussion">("discussion");
  const [commentText, setCommentText] = useState("");
  const [commentVisibility, setCommentVisibility] = useState<"all" | "approvers_only" | "admin_only">("all");
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  if (!activeDrawerDoc) return null;

  const doc = activeDrawerDoc;

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(doc.id, commentText.trim(), commentVisibility);
    setCommentText("");
  };

  const handleInsertMention = (name: string) => {
    setCommentText((prev) => `${prev} @${name} `);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Semi-transparent Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in-0"
        onClick={closeDocumentDrawer}
      />

      {/* Slide-Over Drawer Container */}
      <div className="relative z-50 flex h-full w-full max-w-6xl flex-col border-l border-border bg-background shadow-2xl animate-in slide-in-from-right duration-200">
        {/* ─── Top Drawer Header Bar ───────────────────────────────────────── */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
          {/* Left: Document Identifiers */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2.5 py-1 rounded">
              {doc.referenceNo}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                doc.status === "approved"
                  ? "bg-emerald-500/15 text-emerald-600"
                  : doc.status === "rejected"
                  ? "bg-red-500/15 text-red-600"
                  : doc.status === "in_review" || doc.status === "pending"
                  ? "bg-amber-500/15 text-amber-600"
                  : "bg-slate-500/15 text-slate-600"
              }`}
            >
              {doc.status.replace(/_/g, " ")}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                doc.priority === "urgent"
                  ? "bg-red-500/15 text-red-600"
                  : doc.priority === "high"
                  ? "bg-amber-500/15 text-amber-600"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {doc.priority}
            </span>
            <span className="hidden sm:inline text-sm text-foreground font-semibold truncate max-w-sm">
              {doc.title}
            </span>
          </div>

          {/* Right: Quick Actions & Window Controls */}
          <div className="flex items-center gap-2">
            {/* Quick Approve Button */}
            {doc.status !== "approved" && (
              <Button
                size="sm"
                onClick={() => quickApprove(doc.id)}
                className="h-8.5 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-3"
              >
                <Check className="h-4 w-4" />
                <span>Approve</span>
              </Button>
            )}

            {/* Quick Reject Button */}
            {doc.status !== "rejected" && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => quickReject(doc.id)}
                className="h-8.5 gap-1.5 text-sm font-semibold px-3"
              >
                <X className="h-4 w-4" />
                <span>Reject</span>
              </Button>
            )}

            {/* Minimize to Tray */}
            <button
              onClick={minimizeActiveDrawer}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="Minimize to bottom document tray"
            >
              <Minus className="h-4 w-4" />
            </button>

            {/* Close Drawer */}
            <button
              onClick={closeDocumentDrawer}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ─── Two-Pane Body Container (~65% Left / ~35% Right) ─────────────── */}
        <div className="flex flex-1 overflow-hidden">
          {/* ══════════════════════════════════════════════════════════════════
              LEFT PANE (~65%): Viewer, Metadata & Sign-off Steps
             ══════════════════════════════════════════════════════════════════ */}
          <div className="flex-1 overflow-y-auto border-r border-border p-6 space-y-6 lg:w-[65%]">
            {/* Embedded Document Viewer / PDF Frame */}
            <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
              {/* Viewer Toolbar */}
              <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2 text-xs">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-foreground text-sm">Document Content Preview</span>
                  <span>&middot;</span>
                  <span className="text-xs text-muted-foreground truncate max-w-xs">{doc.title}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(z - 10, 70))}
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                    title="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-xs w-9 text-center font-medium">{zoomLevel}%</span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(z + 10, 150))}
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                    title="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Document Canvas */}
              <div className="p-6 bg-background/50 overflow-x-auto flex justify-center">
                <div
                  style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: "top center" }}
                  className="w-full max-w-2xl rounded-lg border border-border bg-card p-6 shadow-sm space-y-4 font-sans transition-transform"
                >
                  {/* Formal Letterhead */}
                  <div className="flex items-start justify-between border-b border-border pb-4">
                    <div>
                      <h3 className="text-base font-bold tracking-tight text-primary">
                        {activeWorkspace?.name || "PTrail Document Record"}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Official Document Record · Immutable Workflow Audit Trail
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs text-muted-foreground">
                      <div>Ref: {doc.referenceNo}</div>
                      <div>Date: {new Date(doc.createdAt).toLocaleDateString()}</div>
                      <div className="text-amber-600 font-bold">CONFIDENTIAL</div>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="whitespace-pre-wrap leading-relaxed text-foreground font-mono text-xs bg-muted/20 p-3.5 rounded border border-border/50">
                    {doc.body || "No document body available."}
                  </div>

                  {/* Signatures & Stamp block preview */}
                  <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-foreground">Verified & Recorded</div>
                      <div className="font-mono">SHA-256: 48f9...31a2</div>
                    </div>
                    <div className="flex items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-600 font-bold uppercase">
                      <ShieldCheck className="h-4 w-4" />
                      <span>{doc.status.toUpperCase()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Metadata Fields Grid */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider text-muted-foreground">
                Metadata & Custom Attributes
              </h4>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-sm">
                <div>
                  <dt className="text-muted-foreground text-xs font-medium">Author</dt>
                  <dd className="font-semibold text-foreground mt-0.5">{doc.creator.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs font-medium">Current Approver</dt>
                  <dd className="font-semibold text-foreground mt-0.5">{doc.assignee.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs font-medium">SLA Target</dt>
                  <dd className="font-semibold text-foreground mt-0.5">
                    {new Date(doc.slaDeadline).toLocaleString()}
                  </dd>
                </div>
                {Object.entries(doc.customAttributes).map(([key, val]) => (
                  <div key={key}>
                    <dt className="text-muted-foreground text-xs font-medium">{key}</dt>
                    <dd className="font-semibold text-foreground mt-0.5">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Checklist / Sign-Off Workflow Steps */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Sign-Off Checklist & Review Gates
                </h4>
                <span className="text-xs font-medium text-muted-foreground">
                  {doc.signoffSteps.filter((s) => s.status === "completed").length} of{" "}
                  {doc.signoffSteps.length} complete
                </span>
              </div>

              <div className="space-y-2.5">
                {doc.signoffSteps.map((step) => {
                  const isDone = step.status === "completed";
                  const isInProgress = step.status === "in_progress";

                  return (
                    <div
                      key={step.id}
                      className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 text-sm transition-colors ${
                        isDone
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : isInProgress
                          ? "border-amber-500/30 bg-amber-500/5"
                          : "border-border bg-background"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isDone
                              ? "bg-emerald-500 text-white"
                              : isInProgress
                              ? "bg-amber-500 text-white"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isDone ? <Check className="h-3.5 w-3.5" /> : step.order}
                        </div>
                        <div className="space-y-0.5">
                          <div className="font-semibold text-foreground">{step.title}</div>
                          <div className="text-xs text-muted-foreground">
                            Role: <span className="font-semibold text-foreground">{step.requiredRole}</span>
                            {step.assigneeName && ` &middot; Assigned to: ${step.assigneeName}`}
                          </div>
                          {step.notes && (
                            <p className="text-xs italic text-muted-foreground mt-1">
                              &ldquo;{step.notes}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Action for step */}
                      <div className="shrink-0">
                        {isDone ? (
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                            <ShieldCheck className="h-4 w-4" />
                            <span>Signed & Stamped</span>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => approveSignoffStep(doc.id, step.id)}
                            className="h-8 text-xs font-semibold gap-1.5 bg-primary hover:bg-primary/90"
                          >
                            <Stamp className="h-3.5 w-3.5" />
                            <span>Sign & Clear</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              RIGHT PANE (~35%): Audit Trail & Threaded Comments
             ══════════════════════════════════════════════════════════════════ */}
          <div className="flex flex-col border-l border-border bg-muted/10 lg:w-[35%]">
            {/* Tab Selector */}
            <div className="flex border-b border-border bg-muted/40 p-1">
              <button
                onClick={() => setActiveRightTab("discussion")}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-all ${
                  activeRightTab === "discussion"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Discussion ({doc.comments.length})</span>
              </button>

              <button
                onClick={() => setActiveRightTab("audit")}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded py-2 text-sm font-semibold transition-all ${
                  activeRightTab === "audit"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ScrollText className="h-4 w-4" />
                <span>Audit Trail ({doc.auditTrail.length})</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeRightTab === "discussion" ? (
                /* ─── Threaded Discussion & Mentions ────────────────────────── */
                <div className="space-y-4">
                  {/* Mention shortcuts */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium">Quick mention:</span>
                    <button
                      onClick={() => handleInsertMention("Marcus Vance")}
                      className="rounded bg-muted px-2 py-0.5 font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                    >
                      @Marcus Vance
                    </button>
                    <button
                      onClick={() => handleInsertMention("Sarah Chen")}
                      className="rounded bg-muted px-2 py-0.5 font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                    >
                      @Sarah Chen
                    </button>
                  </div>

                  {/* Comment Input */}
                  <form onSubmit={handlePostComment} className="space-y-2.5">
                    <textarea
                      rows={3}
                      placeholder="Add an internal note or use @mention to notify an approver…"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="w-full rounded-lg border border-input bg-background p-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />

                    <div className="flex items-center justify-between">
                      <select
                        value={commentVisibility}
                        onChange={(e: any) => setCommentVisibility(e.target.value)}
                        className="rounded-md border border-input bg-background px-2.5 py-1 text-xs text-muted-foreground focus:outline-none"
                      >
                        <option value="all">Visible to All</option>
                        <option value="approvers_only">Approvers Only</option>
                        <option value="admin_only">Admins Only</option>
                      </select>

                      <Button type="submit" size="sm" className="h-8 gap-1.5 text-xs font-semibold px-3.5">
                        <Send className="h-3.5 w-3.5" />
                        <span>Send</span>
                      </Button>
                    </div>
                  </form>

                  <Separator />

                  {/* Comments List */}
                  <div className="space-y-3">
                    {doc.comments.length === 0 ? (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        No comments or notes yet. Start the discussion above.
                      </div>
                    ) : (
                      doc.comments.map((comm) => (
                        <div
                          key={comm.id}
                          className="rounded-lg border border-border bg-card p-3.5 text-sm space-y-2 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                                {comm.authorName.slice(0, 2).toUpperCase()}
                              </div>
                              <span className="font-semibold text-foreground">{comm.authorName}</span>
                              <span className="text-xs text-muted-foreground">({comm.authorRole})</span>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {new Date(comm.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>

                          <p className="text-foreground leading-relaxed whitespace-pre-wrap text-sm">
                            {comm.body}
                          </p>

                          {comm.visibility !== "all" && (
                            <div className="pt-1 text-xs font-semibold text-amber-600">
                              🔒 {comm.visibility.replace(/_/g, " ").toUpperCase()}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                /* ─── Lifecycle Audit Trail ─────────────────────────────────── */
                <div className="space-y-3">
                  <div className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                    Tamper-evident log with cryptographic verification.
                  </div>

                  <div className="relative pl-4 space-y-4 border-l border-border">
                    {doc.auditTrail.map((ev) => (
                      <div key={ev.id} className="relative space-y-1">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">{ev.actorName}</span>
                          <span>{new Date(ev.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-foreground font-medium">{ev.details}</p>
                        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                          <span>IP: {ev.ipAddress}</span>
                          {ev.checksum && <span>&middot; {ev.checksum}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
