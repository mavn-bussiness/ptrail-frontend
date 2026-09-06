"use client";

import React, { useState, useMemo } from "react";
import {
  ChevronDown,
  ChevronRight,
  Check,
  X,
  Eye,
  MoreHorizontal,
  FileText,
  AlertCircle,
  Clock,
  Download,
  Copy,
  Plus,
  Trash2,
  Tag as TagIcon,
  CheckCircle2,
  XCircle,
  User,
  Shield,
  FileSpreadsheet,
  FileSignature,
  FileCheck,
} from "lucide-react";
import { useWorkflow } from "./workflow-context";
import type {
  WorkflowDocument,
  WorkflowStage,
  DocumentPriority,
  SlaStatus,
} from "@/types/workflow";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { EmptySearchIllustration } from "@/components/illustrations";

export function DocumentTableView() {
  const {
    filteredDocuments,
    isDenseMode,
    filters,
    selectedDocIds,
    toggleSelectDoc,
    selectAllInGroup,
    clearSelection,
    bulkApprove,
    bulkReject,
    openDocumentDrawer,
    updateDocumentStatus,
    updateDocumentPriority,
    reassignDocument,
    quickApprove,
    quickReject,
  } = useWorkflow();

  const availableAssignees = useMemo(() => {
    const map = new Map<number, WorkflowDocument["assignee"]>();
    filteredDocuments.forEach((d) => {
      if (d.assignee && d.assignee.id) {
        map.set(d.assignee.id, d.assignee);
      }
    });
    return Array.from(map.values());
  }, [filteredDocuments]);

  // Collapsed groups state
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  // Group documents based on filters.groupBy
  const groupedDocuments = useMemo(() => {
    const groups: Record<
      string,
      { label: string; color: string; docs: WorkflowDocument[] }
    > = {};

    if (filters.groupBy === "priority") {
      const order: DocumentPriority[] = ["urgent", "high", "medium", "low"];
      const colors: Record<DocumentPriority, string> = {
        urgent: "border-red-500 bg-red-500/10 text-red-600 dark:text-red-400",
        high: "border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        medium: "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400",
        low: "border-slate-500 bg-slate-500/10 text-slate-600 dark:text-slate-400",
      };
      order.forEach((p) => {
        groups[p] = {
          label: `${p.toUpperCase()} PRIORITY`,
          color: colors[p],
          docs: [],
        };
      });
      filteredDocuments.forEach((doc) => {
        if (!groups[doc.priority]) {
          groups[doc.priority] = {
            label: `${doc.priority.toUpperCase()} PRIORITY`,
            color: colors[doc.priority] || "border-border bg-muted text-foreground",
            docs: [],
          };
        }
        groups[doc.priority].docs.push(doc);
      });
    } else if (filters.groupBy === "department") {
      filteredDocuments.forEach((doc) => {
        if (!groups[doc.departmentId]) {
          groups[doc.departmentId] = {
            label: doc.departmentName,
            color: "border-primary/40 bg-primary/10 text-primary",
            docs: [],
          };
        }
        groups[doc.departmentId].docs.push(doc);
      });
    } else {
      // Default: Group by Workflow Stage / Status
      const stages: { stage: WorkflowStage; label: string; color: string }[] = [
        {
          stage: "pending",
          label: "In Review / Pending Approval",
          color: "border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        },
        {
          stage: "draft",
          label: "Draft & Revisions",
          color: "border-slate-500 bg-slate-500/10 text-slate-600 dark:text-slate-400",
        },

        {
          stage: "approved",
          label: "Approved Documents",
          color: "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        },
        {
          stage: "awaiting_revision",
          label: "Awaiting Author Revision",
          color: "border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400",
        },
        {
          stage: "rejected",
          label: "Rejected / Void",
          color: "border-red-500 bg-red-500/10 text-red-600 dark:text-red-400",
        },
      ];

      stages.forEach(({ stage, label, color }) => {
        groups[stage] = { label, color, docs: [] };
      });

      filteredDocuments.forEach((doc) => {
        if (!groups[doc.status]) {
          groups[doc.status] = {
            label: doc.status.replace(/_/g, " ").toUpperCase(),
            color: "border-border bg-muted text-foreground",
            docs: [],
          };
        }
        groups[doc.status].docs.push(doc);
      });
    }

    return groups;
  }, [filteredDocuments, filters.groupBy]);

  const rowHeightClass = isDenseMode ? "h-9" : "h-12";

  // Document type icons
  const typeIcons: Record<string, React.ReactNode> = {
    invoice: <FileSpreadsheet className="h-4 w-4 text-emerald-500" />,
    contract: <FileSignature className="h-4 w-4 text-blue-500" />,
    compliance_approval: <Shield className="h-4 w-4 text-cyan-500" />,
    offer_letter: <FileCheck className="h-4 w-4 text-amber-500" />,
    purchase_order: <FileSpreadsheet className="h-4 w-4 text-sky-500" />,
    nda: <FileText className="h-4 w-4 text-slate-500" />,
  };

  return (
    <div className="relative flex-1 overflow-x-auto bg-muted/20">
      {/* ─── Main Table Structure ────────────────────────────────────────── */}
      <table className="w-full min-w-[980px] border-collapse text-left text-sm">
        {/* Table Column Headers */}
        <thead>
          <tr className="border-b border-border bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <th className="w-10 px-3 py-2.5 text-center">
              <span className="sr-only">Select</span>
            </th>
            <th className="min-w-60 px-3 py-2.5">Document & Reference</th>
            <th className="w-32 px-3 py-2.5">Workflow Status</th>
            <th className="w-38 px-3 py-2.5">Approver / Assignee</th>
            <th className="w-24 px-3 py-2.5">Priority</th>
            <th className="w-32 px-3 py-2.5">SLA Target</th>
            <th className="w-40 px-3 py-2.5">Tags</th>
            <th className="w-36 px-3 py-2.5">Queue / Dept</th>
            <th className="w-28 px-3 py-2.5 text-right pr-4">Quick Actions</th>
          </tr>
        </thead>

        <tbody>
          {Object.entries(groupedDocuments).map(([groupKey, group]) => {
            if (group.docs.length === 0) return null;
            const isCollapsed = !!collapsedGroups[groupKey];
            const groupDocIds = group.docs.map((d) => d.id);
            const allGroupSelected = groupDocIds.every((id) => selectedDocIds.includes(id));

            return (
              <React.Fragment key={groupKey}>
                {/* ─── Group Accordion Header ─────────────────────────────── */}
                <tr className="border-y border-border bg-muted/30 font-medium select-none hover:bg-muted/50 transition-colors">
                  <td colSpan={9} className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleGroup(groupKey)}
                        className="flex items-center gap-1.5 text-sm font-bold text-foreground hover:text-primary transition-colors"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className={`inline-block h-2.5 w-2.5 rounded-full ${group.color.split(" ")[1]}`} />
                        <span>{group.label}</span>
                      </button>

                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-mono font-bold text-muted-foreground">
                        {group.docs.length}
                      </span>

                      <button
                        onClick={() => selectAllInGroup(groupDocIds)}
                        className="ml-2 text-xs text-muted-foreground hover:text-foreground underline decoration-dotted transition-colors"
                      >
                        {allGroupSelected ? "Deselect group" : "Select all"}
                      </button>
                    </div>
                  </td>
                </tr>

                {/* ─── Group Rows ─────────────────────────────────────────── */}
                {!isCollapsed &&
                  group.docs.map((doc) => {
                    const isSelected = selectedDocIds.includes(doc.id);
                    const slaDaysLeft = Math.ceil(
                      (new Date(doc.slaDeadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                    );

                    return (
                      <tr
                        key={doc.id}
                        className={`group border-b border-border/80 transition-colors hover:bg-muted/40 ${rowHeightClass} ${
                          isSelected ? "bg-primary/5" : "bg-card"
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="w-10 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectDoc(doc.id)}
                            className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary/40 cursor-pointer"
                          />
                        </td>

                        {/* Title & Reference */}
                        <td className="px-3">
                          <div className="flex items-center gap-2">
                            <span title={doc.type}>
                              {typeIcons[doc.type] || <FileText className="h-4 w-4 text-muted-foreground" />}
                            </span>
                            <span
                              onClick={() => openDocumentDrawer(doc)}
                              className="font-mono text-xs font-semibold text-primary hover:underline cursor-pointer shrink-0"
                            >
                              {doc.referenceNo}
                            </span>
                            <span
                              onClick={() => openDocumentDrawer(doc)}
                              className="truncate font-semibold text-foreground hover:text-primary transition-colors cursor-pointer max-w-sm text-sm"
                              title={doc.title}
                            >
                              {doc.title}
                            </span>
                          </div>
                        </td>

                        {/* Status Pill (Inline Editable) */}
                        <td className="px-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              className="focus-visible:outline-none"
                            >
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize cursor-pointer hover:opacity-85 transition-opacity ${
                                  doc.status === "approved"
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                    : doc.status === "rejected"
                                    ? "bg-red-500/15 text-red-600 dark:text-red-400"
                                    : doc.status === "pending" || doc.status === "in_review"
                                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    : doc.status === "awaiting_revision"
                                    ? "bg-orange-500/15 text-orange-600 dark:text-orange-400"
                                    : "bg-slate-500/15 text-slate-600 dark:text-slate-400"
                                }`}
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                {doc.status.replace(/_/g, " ")}
                              </span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-44">
                              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Change Stage
                              </DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => updateDocumentStatus(doc.id, "draft")}
                                className="text-sm"
                              >
                                Draft
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateDocumentStatus(doc.id, "pending")}
                                className="text-sm text-amber-600 font-semibold"
                              >
                                In Review
                              </DropdownMenuItem>

                              <DropdownMenuItem
                                onClick={() => updateDocumentStatus(doc.id, "approved")}
                                className="text-sm text-emerald-600 font-bold"
                              >
                                Approved
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateDocumentStatus(doc.id, "awaiting_revision")}
                                className="text-sm text-orange-600 font-medium"
                              >
                                Awaiting Revision
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateDocumentStatus(doc.id, "rejected")}
                                className="text-sm text-red-600 font-medium"
                              >
                                Rejected
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>

                        {/* Assignee Avatar & Name (Inline Editable) */}
                        <td className="px-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger className="focus-visible:outline-none">
                              <div className="flex items-center gap-2 hover:bg-muted/70 rounded px-1.5 py-1 cursor-pointer transition-colors">
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                                  {doc.assignee.name.slice(0, 2).toUpperCase()}
                                </div>
                                <span className="truncate text-sm text-foreground font-medium max-w-28">
                                  {doc.assignee.name.split(" ")[0]}
                                </span>
                              </div>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-60 max-h-72 overflow-y-auto">
                              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Reassign Approver
                              </DropdownMenuLabel>
                              {availableAssignees.length > 0 ? (
                                availableAssignees.map((u) => (
                                  <DropdownMenuItem
                                    key={u.id}
                                    onClick={() =>
                                      reassignDocument(doc.id, {
                                        id: u.id,
                                        name: u.name,
                                        email: u.email,
                                        role: u.role || "Officer",
                                      })
                                    }
                                    className="text-sm cursor-pointer"
                                  >
                                    <span className="font-medium truncate">{u.name}</span>
                                    {u.role && (
                                      <span className="ml-1 text-xs text-muted-foreground">({u.role})</span>
                                    )}
                                  </DropdownMenuItem>
                                ))
                              ) : (
                                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                  No institutional officers loaded
                                </div>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>

                        {/* Priority Badge (Inline Editable) */}
                        <td className="px-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger className="focus-visible:outline-none">
                              <span
                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold uppercase cursor-pointer hover:opacity-80 transition-opacity ${
                                  doc.priority === "urgent"
                                    ? "bg-red-500/15 text-red-600 dark:text-red-400"
                                    : doc.priority === "high"
                                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    : doc.priority === "medium"
                                    ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                                    : "bg-slate-500/15 text-slate-600 dark:text-slate-400"
                                }`}
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                {doc.priority}
                              </span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-36">
                              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Set Priority
                              </DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => updateDocumentPriority(doc.id, "urgent")}
                                className="text-sm text-red-600 font-bold"
                              >
                                URGENT
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateDocumentPriority(doc.id, "high")}
                                className="text-sm text-amber-600 font-bold"
                              >
                                HIGH
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateDocumentPriority(doc.id, "medium")}
                                className="text-sm text-blue-600 font-semibold"
                              >
                                MEDIUM
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateDocumentPriority(doc.id, "low")}
                                className="text-sm text-slate-500 font-medium"
                              >
                                LOW
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>

                        {/* SLA Status & Target Deadline */}
                        <td className="px-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                doc.slaStatus === "breached"
                                    ? "bg-red-500"
                                    : doc.slaStatus === "at_risk"
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              }`}
                            />
                            <span className="font-mono text-xs font-semibold text-muted-foreground">
                              {slaDaysLeft < 0
                                ? "Breached"
                                : slaDaysLeft === 0
                                ? "Due Today"
                                : `${slaDaysLeft}d left`}
                            </span>
                          </div>
                        </td>

                        {/* Tags */}
                        <td className="px-3">
                          <div className="flex items-center gap-1 overflow-hidden">
                            {doc.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap"
                              >
                                #{tag}
                              </span>
                            ))}
                            {doc.tags.length > 2 && (
                              <span className="text-xs font-medium text-muted-foreground">
                                +{doc.tags.length - 2}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Department & Queue */}
                        <td className="px-3">
                          <div className="truncate text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">{doc.queueName}</span>
                          </div>
                        </td>

                        {/* Row Hover Quick Actions Bar */}
                        <td className="px-3 text-right pr-4">
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* Quick Approve */}
                            {doc.status !== "approved" && (
                              <button
                                onClick={() => quickApprove(doc.id)}
                                className="flex h-7 w-7 items-center justify-center rounded hover:bg-emerald-500/15 text-muted-foreground hover:text-emerald-600 transition-colors"
                                title="Quick Approve"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}

                            {/* Quick Reject */}
                            {doc.status !== "rejected" && (
                              <button
                                onClick={() => quickReject(doc.id)}
                                className="flex h-7 w-7 items-center justify-center rounded hover:bg-red-500/15 text-muted-foreground hover:text-red-600 transition-colors"
                                title="Quick Reject"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}

                            {/* Preview Drawer */}
                            <button
                              onClick={() => openDocumentDrawer(doc)}
                              className="flex h-7 w-7 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                              title="Open Detail Drawer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            {/* More Options Dropdown */}
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                className="flex h-7 w-7 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuItem
                                  onClick={() => openDocumentDrawer(doc)}
                                  className="gap-2 text-sm cursor-pointer"
                                >
                                  <Eye className="h-4 w-4" />
                                  <span>View Document</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    navigator.clipboard.writeText(doc.referenceNo);
                                    toast.success(`Copied ${doc.referenceNo}`);
                                  }}
                                  className="gap-2 text-sm cursor-pointer"
                                >
                                  <Copy className="h-4 w-4" />
                                  <span>Copy Reference</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    window.open(`/documents/${doc.id}`, "_blank");
                                  }}
                                  className="gap-2 text-sm cursor-pointer"
                                >
                                  <Download className="h-4 w-4" />
                                  <span>Export / PDF</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => quickReject(doc.id, "Voided by manager")}
                                  className="gap-2 text-sm text-destructive hover:bg-destructive/10 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span>Void / Delete</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>

      {filteredDocuments.length === 0 && (
        <div className="py-16 px-4 flex flex-col items-center justify-center text-center">
          <EmptySearchIllustration size={130} className="mb-2 text-muted-foreground" />
          <h4 className="text-base font-bold text-foreground">No documents found</h4>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            No documents match your active filters or search criteria.
          </p>
        </div>
      )}

      {/* ─── Floating Bulk Actions Toolbar ───────────────────────────────── */}
      {selectedDocIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-xl border border-border bg-popover/95 px-4 py-2.5 shadow-2xl backdrop-blur supports-[backdrop-filter]:bg-popover/80 animate-in fade-in-0 slide-in-from-bottom-3 duration-150">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {selectedDocIds.length}
            </span>
            <span className="text-sm font-medium text-foreground">
              document(s) selected
            </span>
          </div>

          <div className="h-4 w-px bg-border" />

          <button
            onClick={bulkApprove}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            <Check className="h-4 w-4" />
            <span>Approve Selected</span>
          </button>

          <button
            onClick={bulkReject}
            className="flex items-center gap-1.5 rounded-lg bg-destructive px-3.5 py-1.5 text-sm font-semibold text-destructive-foreground shadow-xs hover:bg-destructive/90 transition-colors"
          >
            <X className="h-4 w-4" />
            <span>Reject Selected</span>
          </button>

          <button
            onClick={clearSelection}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors ml-1 font-medium"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
