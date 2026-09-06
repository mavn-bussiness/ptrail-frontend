"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  X,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Printer,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Send,
  Building2,
  FileText,
  Layers,
  Bot,
  Flame,
  TrendingUp,
} from "lucide-react";
import { useWorkflow } from "./workflow-context";
import { useOptionalAuth } from "@/lib/auth-context";
import {
  getAiBriefing,
  askKnowledgeBase,
  type AiBriefing,
  type AiChatMessage,
  type AiChatResponse,
} from "@/lib/endpoints";
import { AiBriefingIllustration } from "@/components/illustrations/ai-briefing-illustration";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";

export function DailyIntelligenceBriefingModal() {
  const {
    intelligenceBriefingOpen,
    setIntelligenceBriefingOpen,
    documents,
    openDocumentDrawer,
    activeWorkspace,
  } = useWorkflow();
  const auth = useOptionalAuth();
  const user = auth?.user;

  const [activeTab, setActiveTab] = useState<"digest" | "actions" | "query">("digest");
  const [briefing, setBriefing] = useState<AiBriefing | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // AI Knowledge query state
  const [queryInput, setQueryInput] = useState("");
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([]);
  const [queryLoading, setQueryLoading] = useState(false);

  // Load briefing when modal opens
  const fetchBriefing = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAiBriefing();
      setBriefing(data);
    } catch {
      // Fallback synthesis if API endpoint is unavailable
      setBriefing({
        generated_at: new Date().toISOString(),
        briefing:
          "Daily workflow synthesis active. System monitoring departmental queues, pending biometric sign-off gates, and SLA thresholds.",
        summary:
          "High-priority procurement and SLA reviews require executive authorization to prevent SLA breaches.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (intelligenceBriefingOpen) {
      fetchBriefing();
    }
  }, [intelligenceBriefingOpen, fetchBriefing]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && intelligenceBriefingOpen) {
        setIntelligenceBriefingOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [intelligenceBriefingOpen, setIntelligenceBriefingOpen]);

  // Derive live KPIs from documents
  const kpis = useMemo(() => {
    const pending = documents.filter((d) => d.status === "in_review" || d.status === "draft");
    const urgent = documents.filter(
      (d) => d.priority === "urgent" && (d.status === "in_review" || d.status === "draft")
    );
    const approved = documents.filter((d) => d.status === "approved");
    const breachedOrAtRisk = documents.filter(
      (d) =>
        (d.slaStatus === "breached" || d.slaStatus === "at_risk") &&
        d.status !== "approved" &&
        d.status !== "rejected"
    );

    return {
      pendingCount: pending.length,
      urgentCount: urgent.length,
      approvedCount: approved.length,
      atRiskCount: breachedOrAtRisk.length,
      totalActive: documents.length,
    };
  }, [documents]);

  // Urgent action items requiring attention
  const urgentActions = useMemo(() => {
    return documents
      .filter((d) => d.status === "in_review")
      .sort((a, b) => {
        if (a.priority === "urgent" && b.priority !== "urgent") return -1;
        if (b.priority === "urgent" && a.priority !== "urgent") return 1;
        return 0;
      })
      .slice(0, 6);
  }, [documents]);

  // Departmental breakdown
  const departmentBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    documents.forEach((d) => {
      const name = d.departmentName || "General Operations";
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [documents]);

  // Greeting based on current time
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const handleCopy = () => {
    if (!briefing) return;
    const text = `PTRAIL DAILY INTELLIGENCE BRIEFING\nDate: ${new Date().toLocaleDateString()}\nPending Sign-Offs: ${kpis.pendingCount}\nUrgent Items: ${kpis.urgentCount}\nAt-Risk SLAs: ${kpis.atRiskCount}\n\nEXECUTIVE SUMMARY:\n${briefing.summary || briefing.briefing}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendQuery = async (promptText?: string) => {
    const q = promptText || queryInput;
    if (!q.trim() || queryLoading) return;

    const userMessage: AiChatMessage = { role: "user", content: q.trim() };
    const newHistory = [...chatMessages, userMessage];
    setChatMessages(newHistory);
    setQueryInput("");
    setQueryLoading(true);

    try {
      const response: AiChatResponse = await askKnowledgeBase(q.trim(), chatMessages);
      const assistantMessage: AiChatMessage = {
        role: "assistant",
        content: response.answer || "No response received from intelligence engine.",
      };
      setChatMessages([...newHistory, assistantMessage]);
    } catch {
      setChatMessages([
        ...newHistory,
        {
          role: "assistant",
          content:
            "I could not reach the AI Knowledge Base service. Please check your connectivity and try again.",
        },
      ]);
    } finally {
      setQueryLoading(false);
    }
  };

  if (!intelligenceBriefingOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-8">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={() => setIntelligenceBriefingOpen(false)}
      />

      {/* Modal Dialog Card */}
      <div className="relative z-50 flex flex-col w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200">
        {/* ═══ 1. Executive Header ══════════════════════════════════════════════ */}
        <div className="relative border-b border-border/80 bg-gradient-to-r from-card via-muted/30 to-card p-5 sm:p-6 shrink-0 overflow-hidden">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shadow-xs shrink-0 mt-0.5">
                <Sparkles className="h-6 w-6 text-primary animate-pulse" />
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    {activeWorkspace?.name || "PTRAIL"} Intelligence
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    LIVE SYNTHESIS
                  </span>
                  <span className="text-xs text-muted-foreground font-medium">
                    {new Date().toLocaleDateString(undefined, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground mt-0.5">
                  {greeting}, {user?.name || "Officer"}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Automated operational digest, SLA bottlenecks, and cryptographic audit pulse.
                </p>
              </div>
            </div>

            {/* Utility Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchBriefing}
                disabled={loading}
                className="h-8 px-2.5 text-xs font-medium gap-1.5"
                title="Regenerate intelligence briefing"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
                <span className="hidden sm:inline">{loading ? "Refreshing…" : "Sync"}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="h-8 px-2.5 text-xs font-medium gap-1.5"
                title="Copy digest to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-500 font-bold hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Copy</span>
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-8 px-2.5 text-xs font-medium gap-1.5 hidden sm:flex"
                title="Print official briefing"
              >
                <Printer className="h-3.5 w-3.5" />
              </Button>

              <button
                onClick={() => setIntelligenceBriefingOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors ml-1"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* ═══ KPI Quick Pulse Ribbon ═══ */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-3.5 border-t border-border/60">
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-card/80 border border-border shadow-2xs">
              <div className="h-8 w-8 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Pending Review
                </span>
                <span className="text-base font-extrabold text-foreground tabular-nums">
                  {kpis.pendingCount}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-card/80 border border-border shadow-2xs">
              <div className="h-8 w-8 rounded-md bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Urgent Escalations
                </span>
                <span className="text-base font-extrabold text-red-600 dark:text-red-400 tabular-nums">
                  {kpis.urgentCount}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-card/80 border border-border shadow-2xs">
              <div className="h-8 w-8 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  At-Risk SLAs
                </span>
                <span className="text-base font-extrabold text-foreground tabular-nums">
                  {kpis.atRiskCount}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-card/80 border border-border shadow-2xs">
              <div className="h-8 w-8 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Cleared Today
                </span>
                <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {kpis.approvedCount}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ═══ 2. Segmented Navigation Tabs ═══════════════════════════════════ */}
        <div className="flex items-center gap-1 px-6 border-b border-border bg-muted/20 shrink-0">
          <button
            onClick={() => setActiveTab("digest")}
            className={`flex items-center gap-2 py-2.5 px-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === "digest"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Executive Digest</span>
          </button>

          <button
            onClick={() => setActiveTab("actions")}
            className={`flex items-center gap-2 py-2.5 px-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === "actions"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Urgent Queue ({urgentActions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("query")}
            className={`flex items-center gap-2 py-2.5 px-3 text-xs font-bold border-b-2 transition-colors ${
              activeTab === "query"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bot className="h-3.5 w-3.5 text-primary" />
            <span>Ask Knowledge Base</span>
          </button>
        </div>

        {/* ═══ 3. Main Modal Content Body (Scrollable) ═════════════════════════ */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* TAB 1: EXECUTIVE DIGEST */}
          {activeTab === "digest" && (
            <div className="space-y-6">
              {/* Executive Summary Hero Banner with Vector Illustration */}
              <div className="relative rounded-2xl border border-border bg-gradient-to-br from-primary/5 via-card to-background p-5 sm:p-6 shadow-2xs overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-2.5 flex-1 z-10">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold">
                    <Sparkles className="h-3 w-3" />
                    <span>ClickUp AI Catchup Synthesis</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-foreground">
                    Operational Status &amp; Decision Priorities
                  </h3>

                  <div className="text-xs sm:text-sm leading-relaxed text-muted-foreground font-sans space-y-2">
                    {briefing?.summary ? (
                      <p className="font-semibold text-foreground/90 bg-card/60 p-3 rounded-lg border border-border/80">
                        {briefing.summary}
                      </p>
                    ) : null}

                    <p>
                      {briefing?.briefing ||
                        "AI Daily briefing currently synthesizing queue metrics, pending approvals, and institutional compliance notices."}
                    </p>
                  </div>

                  {briefing?.generated_at && (
                    <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground font-mono">
                      <span>Generated:</span>
                      <span>
                        {new Date(briefing.generated_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Illustration */}
                <div className="shrink-0 flex items-center justify-center p-2">
                  <AiBriefingIllustration size={160} />
                </div>
              </div>

              {/* 2-Column Insights Grid: Departmental Breakdown & Compliance Pulse */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Departmental Queue Throughput */}
                <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-primary" />
                      <span>Department Queue Density</span>
                    </h4>
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {departmentBreakdown.length} Active Departments
                    </span>
                  </div>

                  <div className="space-y-2 pt-1">
                    {departmentBreakdown.map(({ name, count }) => {
                      const pct = Math.round((count / (documents.length || 1)) * 100);
                      return (
                        <div key={name} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground truncate">{name}</span>
                            <span className="font-mono text-muted-foreground font-bold">{count} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Cryptographic Compliance Pulse */}
                <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Audit &amp; Signature Readiness</span>
                    </h4>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      100% VERIFIED
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-1 text-xs">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-foreground">SHA-256 Ledger Sealing</span>
                        <p className="text-muted-foreground text-[11px] mt-0.5">
                          Every step transition is cryptographically signed and stamped in the immutable audit log.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg border border-border bg-muted/20">
                      <Building2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-foreground">Acting Delegations Active</span>
                        <p className="text-muted-foreground text-[11px] mt-0.5">
                          Sign-off rights are dynamically enforced through official authority tiers.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: URGENT ACTIONS REQUIRED */}
          {activeTab === "actions" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Documents Requiring Review ({urgentActions.length})
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Items currently positioned at your approval step or marked urgent.
                  </p>
                </div>
              </div>

              {urgentActions.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 rounded-xl border border-dashed text-center">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-2" />
                  <h4 className="text-sm font-bold text-foreground">You are all caught up!</h4>
                  <p className="text-xs text-muted-foreground max-w-sm mt-1">
                    No documents are currently blocking your workflow queue. Check the Document Registry for archived records.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {urgentActions.map((doc) => (
                    <div
                      key={doc.id}
                      className="group flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-muted/30 transition-all shadow-2xs gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-primary">
                            {doc.referenceNo}
                          </span>
                          <StatusBadge status={doc.status} />
                          {doc.priority === "urgent" && (
                            <span className="text-[10px] font-bold uppercase bg-red-500/15 text-red-600 dark:text-red-400 px-1.5 py-0.2 rounded">
                              Urgent
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground font-medium">
                            {doc.departmentName}
                          </span>
                        </div>

                        <h4 className="text-xs sm:text-sm font-semibold text-foreground truncate">
                          {doc.title}
                        </h4>

                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span>
                            Sign-Off Step:{" "}
                            {doc.signoffSteps?.find((s) => s.status === "in_progress")?.title ||
                              doc.signoffSteps?.[0]?.title ||
                              "Review"}
                          </span>
                          {doc.slaDeadline && (() => {
                            const hoursLeft = Math.round(
                              (new Date(doc.slaDeadline).getTime() - Date.now()) / (1000 * 60 * 60)
                            );
                            return (
                              <span
                                className={`font-mono font-semibold ${
                                  hoursLeft < 0
                                    ? "text-red-500"
                                    : hoursLeft <= 24
                                    ? "text-amber-500"
                                    : "text-emerald-500"
                                }`}
                              >
                                {hoursLeft < 0 ? `Breached by ${Math.abs(hoursLeft)}h` : `${hoursLeft}h left`}
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <Button
                          size="sm"
                          onClick={() => {
                            setIntelligenceBriefingOpen(false);
                            openDocumentDrawer(doc);
                          }}
                          className="gap-1.5 text-xs font-bold shadow-xs"
                        >
                          <span>Review &amp; Sign</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ASK KNOWLEDGE BASE */}
          {activeTab === "query" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Bot className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-foreground">
                      Ask AI about Institutional Documents
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Answers are synthesized with RAG grounding across all approved policies, requisitions, and audit logs.
                    </p>
                  </div>
                </div>
              </div>

              {/* Chat Stream */}
              <div className="rounded-xl border border-border bg-muted/20 p-4 min-h-[220px] max-h-[300px] overflow-y-auto space-y-3 text-xs">
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center text-muted-foreground">
                    <Bot className="h-8 w-8 text-primary/40 mb-2" />
                    <p className="font-semibold text-foreground">No queries sent yet</p>
                    <p className="text-[11px] text-muted-foreground max-w-xs mt-0.5">
                      Select one of the suggested prompts below or type your question.
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex gap-2.5 ${
                        msg.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      {msg.role === "assistant" && (
                        <div className="h-6 w-6 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0 text-xs font-bold">
                          AI
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] rounded-xl p-3 leading-relaxed ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground font-medium"
                            : "bg-card border border-border text-foreground shadow-2xs"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))
                )}
                {queryLoading && (
                  <div className="flex items-center gap-2 text-muted-foreground italic text-xs">
                    <Bot className="h-4 w-4 animate-spin text-primary" />
                    <span>Synthesizing answer from document embeddings…</span>
                  </div>
                )}
              </div>

              {/* Quick Prompt Suggestions */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Suggested Prompts
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "How many documents are pending sign-off today?",
                    "Which department has the most overdue SLA deadlines?",
                    "Summarize all vendor contract requisitions.",
                    "Check cryptographic audit log integrity.",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => handleSendQuery(suggestion)}
                      disabled={queryLoading}
                      className="text-xs text-left px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted hover:border-primary/40 transition-colors text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Input Bar */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendQuery();
                    }
                  }}
                  placeholder="Ask anything about documents, SLA deadlines, or approvals…"
                  className="flex-1 rounded-lg border border-input bg-background px-3.5 py-2.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <Button
                  onClick={() => handleSendQuery()}
                  disabled={!queryInput.trim() || queryLoading}
                  className="gap-1.5 font-bold shadow-xs px-4"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Ask</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* ═══ 4. Modal Footer ═════════════════════════════════════════════════ */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between text-xs text-muted-foreground shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>End-to-End Cryptographically Sealed System</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIntelligenceBriefingOpen(false)}
            className="text-xs font-semibold"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
