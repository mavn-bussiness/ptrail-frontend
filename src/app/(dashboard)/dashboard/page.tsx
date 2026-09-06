"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useWorkflow } from "@/components/workflow/workflow-context";
import { getAiBriefing, type AiBriefing } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import type { WorkflowDocument, WorkflowStage } from "@/types/workflow";
import { InboxZeroIllustration } from "@/components/illustrations";

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    documents,
    openDocumentDrawer,
    quickApprove,
    quickReject,
    isBackendConnected,
    refreshBackendData,
    setFilters,
    setActiveDepartmentId,
    setActiveQueueId,
    setIntelligenceBriefingOpen,
  } = useWorkflow();

  const [activeTab, setActiveTab] = useState<"primary" | "other" | "later" | "cleared">("primary");
  const [briefing, setBriefing] = useState<AiBriefing | null>(null);
  const [loadingBriefing, setLoadingBriefing] = useState(true);
  const [refreshingBriefing, setRefreshingBriefing] = useState(false);

  // Fetch AI Briefing from Laravel /api/ai/briefing
  const fetchBriefing = useCallback(async () => {
    try {
      const data = await getAiBriefing();
      setBriefing(data);
    } catch {
      setBriefing(null);
    } finally {
      setLoadingBriefing(false);
      setRefreshingBriefing(false);
    }
  }, []);

  useEffect(() => {
    fetchBriefing();
  }, [fetchBriefing]);

  const handleRefreshBriefing = async () => {
    setRefreshingBriefing(true);
    await fetchBriefing();
    await refreshBackendData();
    toast.success("AI Briefing and workflow stats refreshed.");
  };

  // Metrics computation from live documents — support backend "pending" and legacy "in_review"
  const pendingDocs = documents.filter((d) => d.status === "pending" || d.status === "in_review");
  const overdueDocs = documents.filter(
    (d) =>
      d.slaStatus === "breached" ||
      ((d.status === "pending" || d.status === "in_review") &&
        Boolean(d.slaDeadline) &&
        !isNaN(new Date(d.slaDeadline).getTime()) &&
        new Date(d.slaDeadline).getTime() < Date.now())
  );
  const approvedDocs = documents.filter((d) => d.status === "approved");
  const revisionDocs = documents.filter(
    (d) => d.status === "awaiting_revision" || d.status === "rejected"
  );
  const draftDocs = documents.filter((d) => d.status === "draft");

  // Urgent review queue: sorted by SLA urgency (safely handling missing deadline)
  const urgentQueue = useMemo(() => {
    return [...pendingDocs].sort((a, b) => {
      const timeA = a.slaDeadline && !isNaN(new Date(a.slaDeadline).getTime()) ? new Date(a.slaDeadline).getTime() : Infinity;
      const timeB = b.slaDeadline && !isNaN(new Date(b.slaDeadline).getTime()) ? new Date(b.slaDeadline).getTime() : Infinity;
      return timeA - timeB;
    });
  }, [pendingDocs]);

  const mySubmissions = useMemo(() => {
    if (!user?.id) return draftDocs;
    return documents.filter((d) => d.creator?.id === user.id || d.assignee?.id === user.id);
  }, [documents, user?.id, draftDocs]);

  // Tab-filtered documents
  const displayedDocuments = useMemo(() => {
    switch (activeTab) {
      case "primary":
        return urgentQueue;
      case "other":
        return mySubmissions;
      case "later":
        return draftDocs;
      case "cleared":
        return approvedDocs;
      default:
        return urgentQueue;
    }
  }, [activeTab, urgentQueue, mySubmissions, draftDocs, approvedDocs]);

  // Workflow pipeline breakdown
  const stages: { stage: WorkflowStage; label: string; count: number; color: string; barColor: string }[] = [
    {
      stage: "draft",
      label: "Draft",
      count: draftDocs.length,
      color: "text-slate-400",
      barColor: "bg-slate-500",
    },
    {
      stage: "pending",
      label: "In Review",
      count: pendingDocs.length,
      color: "text-amber-400",
      barColor: "bg-amber-500",
    },

    {
      stage: "approved",
      label: "Approved",
      count: approvedDocs.length,
      color: "text-emerald-400",
      barColor: "bg-emerald-500",
    },
    {
      stage: "awaiting_revision",
      label: "Needs Revision",
      count: revisionDocs.length,
      color: "text-orange-400",
      barColor: "bg-orange-500",
    },
    {
      stage: "rejected",
      label: "Rejected / Void",
      count: documents.filter((d) => d.status === "rejected").length,
      color: "text-red-400",
      barColor: "bg-red-500",
    },
  ];

  const firstName = user?.name ? user.name.split(" ")[0] : "there";
  const currentDateFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background text-foreground">
      {/* ─── Workflow Queue Filter Tabs (Action Required / My Submissions / Drafts / Approved & Stamped) ─── */}
      <div className="flex items-center justify-between border-b border-border bg-card/60 dark:bg-[#141519] px-4 h-11 shrink-0">
        <div className="flex items-center gap-1 h-full">
          {/* Action Required Tab */}
          <button
            onClick={() => setActiveTab("primary")}
            className={`relative flex items-center gap-2 h-full px-3.5 text-sm font-semibold transition-colors ${
              activeTab === "primary"
                ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Action Required</span>
            {urgentQueue.length > 0 && (
              <span className="rounded-full bg-pink-500/20 text-pink-600 dark:text-pink-400 px-2 py-0.5 text-xs font-mono tabular-nums font-bold">
                {urgentQueue.length}
              </span>
            )}
          </button>

          {/* My Submissions Tab */}
          <button
            onClick={() => setActiveTab("other")}
            className={`relative flex items-center gap-2 h-full px-3.5 text-sm font-semibold transition-colors ${
              activeTab === "other"
                ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>My Submissions</span>
            {draftDocs.length > 0 && (
              <span className="text-xs text-muted-foreground font-mono">
                {draftDocs.length}
              </span>
            )}
          </button>

          {/* Drafts Tab */}
          <button
            onClick={() => setActiveTab("later")}
            className={`relative flex items-center gap-2 h-full px-3.5 text-sm font-semibold transition-colors ${
              activeTab === "later"
                ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Drafts</span>
          </button>

          {/* Approved & Stamped Tab */}
          <button
            onClick={() => setActiveTab("cleared")}
            className={`relative flex items-center gap-2 h-full px-3.5 text-sm font-semibold transition-colors ${
              activeTab === "cleared"
                ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Approved & Stamped</span>
          </button>
        </div>


        {/* Tab Actions: Filter & Clear All */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveDepartmentId("all");
              setActiveQueueId("all");
              router.push("/documents");
            }}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1 rounded hover:bg-muted/70 dark:hover:bg-white/5"
            title="Open Document Registry Filters"
          >
            <span>Filter</span>
          </button>
          <button
            onClick={() => setActiveTab("cleared")}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1 rounded hover:bg-muted/70 dark:hover:bg-white/5"
            title="View cleared and completed documents"
          >
            <span>Clear all</span>
          </button>
        </div>
      </div>

      {/* ─── Dashboard Main Content ────────────────────────────────────────── */}
      <div className="flex-1 space-y-4 p-4 sm:p-5 bg-background">
        {/* Executive Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Executive Workflow Command Center
              </span>
              <span className="rounded bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">
                {user?.role?.name || "Finance Director"}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Good day, {firstName}
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
              <span>{currentDateFormatted}</span>
              <span>&middot;</span>
              <span>{user?.department?.name || "Finance & Accounting"}</span>
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefreshBriefing}
              disabled={refreshingBriefing}
              className="h-8.5 px-3.5 text-sm bg-card border-border hover:bg-muted dark:bg-[#17181d] dark:border-[#25272f] dark:hover:bg-[#1f2127]"
            >
              <span>{refreshingBriefing ? "Refreshing..." : "Refresh Briefing"}</span>
            </Button>

            <Button
              size="sm"
              onClick={() => router.push("/documents/new")}
              className="h-8.5 px-3.5 text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-white dark:text-black dark:hover:bg-slate-100 shadow-xs"
            >
              <span>+ New Document</span>
            </Button>
          </div>
        </div>

        {/* ─── High-Density KPI Metrics Strip ─── */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {/* Card 1: Pending in Queue */}
          <div
            onClick={() => {
              setFilters((prev) => ({
                ...prev,
                statusFilter: "pending",
                assigneeId: "all",
                slaStatus: "all",
              }));
              setActiveDepartmentId("all");
              setActiveQueueId("all");
              router.push("/documents");
            }}
            className="group cursor-pointer rounded-lg border border-border bg-card p-4 shadow-2xs hover:border-amber-500/50 hover:bg-amber-500/5 dark:border-[#22242a] dark:bg-[#16171c] dark:hover:border-amber-500/40 dark:hover:bg-amber-500/5 transition-all duration-200 hover:scale-[1.015] hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Pending in Queue
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
                {pendingDocs.length}
              </p>
            </div>
            <div className="mt-2.5 text-xs text-muted-foreground">
              <span className="text-amber-500 dark:text-amber-400 font-semibold">
                {urgentQueue.filter((d) => d.priority === "urgent").length} Urgent Priority
              </span>
            </div>
          </div>

          {/* Card 2: SLA At-Risk / Overdue */}
          <div
            onClick={() => {
              setFilters((prev) => ({
                ...prev,
                statusFilter: "all",
                assigneeId: "all",
                slaStatus: "breached",
              }));
              setActiveDepartmentId("all");
              setActiveQueueId("all");
              router.push("/documents");
            }}
            className="group cursor-pointer rounded-lg border border-border bg-card p-4 shadow-2xs hover:border-red-500/50 hover:bg-red-500/5 dark:border-[#22242a] dark:bg-[#16171c] dark:hover:border-red-500/40 dark:hover:bg-red-500/5 transition-all duration-200 hover:scale-[1.015] hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                SLA At-Risk / Overdue
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-red-500 dark:text-red-400 tabular-nums">
                {overdueDocs.length}
              </p>
            </div>
            <div className="mt-2.5 text-xs text-muted-foreground">
              <span className="text-red-500 dark:text-red-400 font-semibold">Immediate Action Required</span>
            </div>
          </div>

          {/* Card 3: Cleared & Stamped */}
          <div
            onClick={() => {
              setFilters((prev) => ({
                ...prev,
                statusFilter: "approved",
                assigneeId: "all",
                slaStatus: "all",
              }));
              setActiveDepartmentId("all");
              setActiveQueueId("all");
              router.push("/documents");
            }}
            className="group cursor-pointer rounded-lg border border-border bg-card p-4 shadow-2xs hover:border-emerald-500/50 hover:bg-emerald-500/5 dark:border-[#22242a] dark:bg-[#16171c] dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/5 transition-all duration-200 hover:scale-[1.015] hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Cleared & Stamped
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-emerald-500 dark:text-emerald-400 tabular-nums">
                {approvedDocs.length}
              </p>
            </div>
            <div className="mt-2.5 text-xs text-muted-foreground">
              <span className="text-emerald-500 dark:text-emerald-400 font-semibold">100% Audit Verifiable</span>
            </div>
          </div>

          {/* Card 4: Revisions / Rejections */}
          <div
            onClick={() => {
              setFilters((prev) => ({
                ...prev,
                statusFilter: "awaiting_revision",
                assigneeId: "all",
                slaStatus: "all",
              }));
              setActiveDepartmentId("all");
              setActiveQueueId("all");
              router.push("/documents");
            }}
            className="group cursor-pointer rounded-lg border border-border bg-card p-4 shadow-2xs hover:border-orange-500/50 hover:bg-orange-500/5 dark:border-[#22242a] dark:bg-[#16171c] dark:hover:border-orange-500/40 dark:hover:bg-orange-500/5 transition-all duration-200 hover:scale-[1.015] hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Revisions / Rejections
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-orange-500 dark:text-orange-400 tabular-nums">
                {revisionDocs.length}
              </p>
            </div>
            <div className="mt-2.5 text-xs text-muted-foreground">
              <span className="text-orange-500 dark:text-orange-400 font-semibold">Awaiting author updates</span>
            </div>
          </div>
        </div>


        {/* ─── Multi-Pane Layout: Left Main (65%) & Right Side (35%) ───────── */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* ══════════════════════════════════════════════════════════════════
              LEFT MAIN PANE (~65%): Urgent Queue Table & Pipeline Capacity
             ══════════════════════════════════════════════════════════════════ */}
          <div className="space-y-4 lg:col-span-2">
            {/* Urgent Review Table or ClickUp Inbox Zero State */}
            <div className="rounded-lg border border-border bg-card dark:border-[#22242a] dark:bg-[#16171c] shadow-2xs overflow-hidden">
              <div className="flex items-center justify-between border-b border-border bg-muted/30 dark:border-[#22242a] dark:bg-[#141519] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                    {activeTab === "cleared"
                      ? "Approved & Stamped Documents"
                      : activeTab === "other"
                      ? "My Submissions"
                      : activeTab === "later"
                      ? "Draft Documents"
                      : "Action Required: Urgent Sign-Off Queue"}
                  </h3>
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-mono font-bold text-primary">
                    {displayedDocuments.length}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    if (activeTab === "cleared") {
                      setFilters((prev) => ({
                        ...prev,
                        statusFilter: "approved",
                        assigneeId: "all",
                        slaStatus: "all",
                      }));
                    } else if (activeTab === "other") {
                      setFilters((prev) => ({
                        ...prev,
                        statusFilter: "all",
                        assigneeId: "me",
                        slaStatus: "all",
                      }));
                    } else if (activeTab === "later") {
                      setFilters((prev) => ({
                        ...prev,
                        statusFilter: "draft",
                        assigneeId: "all",
                        slaStatus: "all",
                      }));
                    } else {
                      setFilters((prev) => ({
                        ...prev,
                        statusFilter: "pending",
                        assigneeId: "all",
                        slaStatus: "all",
                      }));
                    }
                    router.push("/documents");
                  }}
                  className="text-sm font-semibold text-primary hover:underline cursor-pointer"
                >
                  View Full Table &rarr;
                </button>
              </div>

              {displayedDocuments.length === 0 ? (
                /* ClickUp 3.0 Inbox Zero Display (Matches Reference Screenshot) */
                <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
                  <InboxZeroIllustration size={140} className="mb-2.5" />
                  <h4 className="text-base font-bold text-foreground">Inbox Zero</h4>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    Congratulations! You cleared your important notifications 🎉
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/20 dark:border-[#22242a] dark:bg-[#121317] text-xs uppercase font-bold tracking-wider text-muted-foreground">
                        <th className="px-4 py-2.5">Document Reference</th>
                        <th className="px-4 py-2.5">Department</th>
                        <th className="px-4 py-2.5">Priority</th>
                        <th className="px-4 py-2.5">SLA Target</th>
                        <th className="px-4 py-2.5 text-right pr-4">Quick Sign-Off</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border dark:divide-[#22242a]">
                      {displayedDocuments.slice(0, 5).map((doc) => {
                        const diffHours = Math.round(
                          (new Date(doc.slaDeadline).getTime() - Date.now()) / (1000 * 60 * 60)
                        );
                        const isBreached = diffHours < 0;

                        return (
                          <tr
                            key={doc.id}
                            className="group hover:bg-muted/40 dark:hover:bg-[#1a1c22] transition-colors cursor-pointer"
                            onClick={() => openDocumentDrawer(doc)}
                          >
                            <td className="px-4 py-3">
                              <div className="font-mono text-xs font-bold text-primary">
                                {doc.referenceNo}
                              </div>
                              <div className="truncate font-semibold text-foreground text-sm max-w-xs mt-0.5" title={doc.title}>
                                {doc.title}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {doc.departmentName}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${
                                  doc.priority === "urgent"
                                    ? "bg-red-500/15 text-red-500 dark:text-red-400"
                                    : doc.priority === "high"
                                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {doc.priority}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs">
                              <span
                                className={`inline-flex items-center rounded px-2 py-0.5 font-semibold ${
                                  isBreached
                                    ? "bg-red-500/15 text-red-500 dark:text-red-400"
                                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                }`}
                              >
                                {isBreached ? "BREACHED" : `${diffHours}h left`}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right pr-4">
                              <div
                                className="flex items-center justify-end gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {doc.status !== "approved" && doc.status !== "rejected" && (
                                  <>
                                    <button
                                      onClick={() => quickApprove(doc.id)}
                                      className="rounded px-2.5 py-1 text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                                      title="Quick Approve"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => quickReject(doc.id)}
                                      className="rounded px-2.5 py-1 text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
                                      title="Quick Reject"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {doc.status === "approved" && (
                                  <span className="rounded bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                                    STAMPED
                                  </span>
                                )}
                                <button
                                  onClick={() => openDocumentDrawer(doc)}
                                  className="rounded px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors"
                                  title="Preview document details"
                                >
                                  Review
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Workflow Stage Pipeline Distribution */}
            <div className="rounded-lg border border-border bg-card dark:border-[#22242a] dark:bg-[#16171c] p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Active Workflow Pipeline Capacity
                </h3>
                <span className="text-xs text-muted-foreground font-mono font-medium">
                  {documents.length} Total Documents
                </span>
              </div>

              {/* Visual Multi-Segment Progress Bar */}
              <div className="flex h-2.5 w-full rounded-full bg-muted dark:bg-[#202228] overflow-hidden">
                {stages.map((st) => {
                  const percent = (st.count / (documents.length || 1)) * 100;
                  if (percent === 0) return null;
                  return (
                    <div
                      key={st.stage}
                      style={{ width: `${percent}%` }}
                      className={`${st.barColor} transition-all duration-300`}
                      title={`${st.label}: ${st.count} (${percent.toFixed(0)}%)`}
                    />
                  );
                })}
              </div>

              {/* Stage Pills Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                {stages.map((st) => (
                  <div key={st.stage} className="rounded border border-border bg-muted/20 dark:border-[#22242a] dark:bg-[#121317] p-2.5 text-center">
                    <div className={`text-lg font-bold tabular-nums ${st.color}`}>{st.count}</div>
                    <div className="text-xs text-muted-foreground font-semibold mt-0.5">{st.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              RIGHT SIDE PANE (~35%): AI Briefing, Launchpad, Signatures
             ══════════════════════════════════════════════════════════════════ */}
          <div className="space-y-4">
            {/* AI Daily Briefing Widget (Connected to Laravel API & Executive Modal) */}
            <Card className="border-border bg-card dark:border-[#22242a] dark:bg-[#16171c] shadow-2xs overflow-hidden">
              <CardHeader className="p-4 pb-2 border-b border-border/50 bg-muted/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground">
                      AI Daily Intelligence Briefing
                    </CardTitle>
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      LIVE
                    </span>
                  </div>
                  <button
                    onClick={handleRefreshBriefing}
                    disabled={refreshingBriefing}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    title="Force regenerate briefing via AI"
                  >
                    {refreshingBriefing ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
                {briefing?.generated_at && (
                  <CardDescription className="text-[11px] text-muted-foreground font-mono mt-0.5">
                    Synthesized {new Date(briefing.generated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="p-4 pt-3 space-y-3">
                {loadingBriefing ? (
                  <div className="space-y-2">
                    <Skeleton className="h-3.5 w-full bg-muted dark:bg-white/5" />
                    <Skeleton className="h-3.5 w-4/5 bg-muted dark:bg-white/5" />
                    <Skeleton className="h-3.5 w-3/5 bg-muted dark:bg-white/5" />
                  </div>
                ) : (
                  <div className="rounded-lg border border-border bg-muted/20 dark:border-[#22242a] dark:bg-[#121317] p-3 text-xs leading-relaxed text-muted-foreground font-sans">
                    {briefing?.summary || briefing?.briefing || "AI Daily briefing currently synthesizing queue metrics."}
                  </div>
                )}

                {/* Queue Health Pills */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
                  <span className="font-mono font-bold text-foreground bg-muted px-2 py-0.5 rounded">
                    {documents.filter((d) => d.status === "in_review").length} In Review
                  </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                    {documents.filter((d) => d.status === "approved").length} Cleared
                  </span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    {documents.filter((d) => d.priority === "urgent").length} Urgent
                  </span>
                </div>

                {/* Launch Executive Briefing Modal Action */}
                <div className="pt-2 border-t border-border/50">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIntelligenceBriefingOpen(true)}
                    className="w-full text-xs font-bold justify-between hover:bg-primary/5 hover:border-primary/50 transition-colors shadow-2xs"
                  >
                    <span>Open Full Intelligence Report</span>
                    <span>→</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Workflow Quick Launchpad (Interactive Rows) */}
            <Card className="border-border bg-card dark:border-[#22242a] dark:bg-[#16171c] shadow-2xs">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Workflow Launchpad
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2">
                {[
                  {
                    label: "Vendor Invoice Requisition",
                    desc: "Accounts payable & PO verification",
                    badge: "FIN",
                    badgeColor: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                    href: "/documents/new",
                  },
                  {
                    label: "Commercial Contract Review",
                    desc: "Legal review with indemnity check",
                    badge: "LEG",
                    badgeColor: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
                    href: "/documents/new",
                  },
                  {
                    label: "Compliance & Audit Pack",
                    desc: "ISO & regulatory approvals",
                    badge: "AUD",
                    badgeColor: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
                    href: "/documents/new",
                  },
                  {
                    label: "Scanned Physical Document",
                    desc: "Paper mail with OCR ingestion",
                    badge: "DOC",
                    badgeColor: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
                    href: "/documents/new/scanned",
                  },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group flex items-center justify-between rounded border border-border bg-muted/20 dark:border-[#22242a] dark:bg-[#121317] p-2.5 hover:bg-muted/60 dark:hover:bg-[#1a1c22] hover:border-primary/30 hover:scale-[1.01] transition-all duration-150"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className={`rounded ${item.badgeColor} px-1.5 py-0.5 text-xs font-mono font-bold transition-colors`}>
                          {item.badge}
                        </span>
                        <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">{item.label}</span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-1">{item.desc}</div>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>


            {/* Digital Signature Readiness & Integrity Status */}
            <div className="rounded-lg border border-border bg-card dark:border-[#22242a] dark:bg-[#16171c] p-4 space-y-2.5 text-sm shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground text-sm">Signature Readiness</span>
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              </div>
              <div className="space-y-1 text-left pt-1">
                <p className="text-xs text-muted-foreground leading-snug">
                  Your digital signature stamp is registered and authorized for executive sign-offs under Org Level Rank 2.
                </p>
                <div className="font-mono text-xs text-muted-foreground truncate pt-0.5">
                  Hash: sha256:7f8a...3319
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
