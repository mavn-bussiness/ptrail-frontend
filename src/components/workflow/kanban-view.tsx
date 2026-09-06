"use client";

import React, { useState, useMemo } from "react";
import {
  Clock,
  Check,
  X,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowDownToLine,
  CheckCircle2,
} from "lucide-react";
import {
  InvoiceIcon,
  ContractIcon,
  ComplianceIcon,
  OfferLetterIcon,
  PurchaseOrderIcon,
  GenericDocIcon,
} from "@/components/illustrations";
import { useWorkflow } from "./workflow-context";
import type { WorkflowDocument, WorkflowStage } from "@/types/workflow";
import { toast } from "sonner";

interface StageConfig {
  stage: WorkflowStage;
  title: string;
  color: string;
  dot: string;
  badgeColor: string;
  dropBorder: string;
}

const STAGES: StageConfig[] = [
  {
    stage: "draft",
    title: "Draft & Pending Review",
    color: "border-t-slate-500",
    dot: "bg-slate-500",
    badgeColor: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
    dropBorder: "border-slate-500 bg-slate-500/5 ring-slate-500/30",
  },
  {
    stage: "pending",
    title: "In Review / Approval Queue",
    color: "border-t-amber-500",
    dot: "bg-amber-500",
    badgeColor: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    dropBorder: "border-amber-500 bg-amber-500/5 ring-amber-500/30",
  },
  {
    stage: "approved",
    title: "Approved & Cleared",
    color: "border-t-emerald-500",
    dot: "bg-emerald-500",
    badgeColor: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    dropBorder: "border-emerald-500 bg-emerald-500/5 ring-emerald-500/30",
  },
  {
    stage: "rejected",
    title: "Rejected / Needs Revision",
    color: "border-t-rose-500",
    dot: "bg-rose-500",
    badgeColor: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    dropBorder: "border-rose-500 bg-rose-500/5 ring-rose-500/30",
  },
];

type BoardWidthMode = "compact" | "standard" | "wide" | "stretch";
type BoardHeightMode = "adaptive" | "full";
type CardDensity = "compact" | "standard" | "detailed";

export function KanbanView() {
  const {
    filteredDocuments,
    openDocumentDrawer,
    updateDocumentStatus,
    reorderDocuments,
    quickApprove,
    quickReject,
  } = useWorkflow();

  // Layout & Adaptability Controls
  const [autoFitToCards, setAutoFitToCards] = useState<boolean>(true);
  const [boardWidthMode, setBoardWidthMode] = useState<BoardWidthMode>("stretch");
  const [boardHeightMode, setBoardHeightMode] = useState<BoardHeightMode>("adaptive");
  const [cardDensity, setCardDensity] = useState<CardDensity>("standard");
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});

  // Drag & Drop State
  const [draggingDocId, setDraggingDocId] = useState<number | null>(null);
  const [activeDropStage, setActiveDropStage] = useState<WorkflowStage | null>(null);
  const [dragOverDocId, setDragOverDocId] = useState<number | null>(null);

  const typeIcons: Record<string, React.ReactNode> = {
    invoice: <InvoiceIcon size={14} className="text-emerald-500" />,
    contract: <ContractIcon size={14} className="text-indigo-500" />,
    compliance_approval: <ComplianceIcon size={14} className="text-cyan-500" />,
    offer_letter: <OfferLetterIcon size={14} className="text-amber-500" />,
    purchase_order: <PurchaseOrderIcon size={14} className="text-blue-500" />,
    nda: <ContractIcon size={14} className="text-violet-500" />,
  };

  // Group documents by stage
  const stageDocs = useMemo(() => {
    const map: Record<WorkflowStage, WorkflowDocument[]> = {
      draft: [],
      pending: [],
      in_review: [],
      approved: [],
      rejected: [],
      awaiting_revision: [],
    };

    filteredDocuments.forEach((d) => {
      if (d.status === "rejected" || d.status === "awaiting_revision") {
        map.rejected.push(d);
      } else if (d.status === "pending" || d.status === "in_review") {
        map.pending.push(d);
      } else if (d.status === "approved") {
        map.approved.push(d);
      } else {
        map.draft.push(d);
      }
    });

    return map;
  }, [filteredDocuments]);

  // Toggle stage collapse manually
  const toggleStageCollapse = (stage: WorkflowStage) => {
    setCollapsedStages((prev) => ({
      ...prev,
      [stage]: !prev[stage],
    }));
  };

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, doc: WorkflowDocument) => {
    e.dataTransfer.setData("text/plain", doc.id.toString());
    e.dataTransfer.effectAllowed = "move";
    setDraggingDocId(doc.id);
  };

  const handleDragEnd = () => {
    setDraggingDocId(null);
    setActiveDropStage(null);
    setDragOverDocId(null);
  };

  const handleColumnDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleColumnDragEnter = (stage: WorkflowStage) => {
    setActiveDropStage(stage);
  };

  const handleColumnDrop = (e: React.DragEvent, targetStage: WorkflowStage) => {
    e.preventDefault();
    e.stopPropagation();
    const docIdStr = e.dataTransfer.getData("text/plain");
    const docId = Number(docIdStr);

    if (isNaN(docId) || docId <= 0) return;

    const sourceDoc = filteredDocuments.find((d) => d.id === docId);
    if (!sourceDoc) return;

    // Normalizing status to canonical target
    const resolvedTarget: WorkflowStage =
      targetStage === "pending"
        ? "pending"
        : targetStage === "rejected"
        ? "rejected"
        : targetStage === "approved"
        ? "approved"
        : "draft";

    if (sourceDoc.status !== resolvedTarget) {
      if (resolvedTarget === "approved") {
        quickApprove(docId, "Moved via Kanban Board");
      } else if (resolvedTarget === "rejected") {
        quickReject(docId, "Moved via Kanban Board");
      } else {
        reorderDocuments(docId, null, resolvedTarget);
        const stageConfig = STAGES.find((s) => s.stage === targetStage);
        toast.success(`Moved ${sourceDoc.referenceNo} to ${stageConfig?.title || targetStage}`);
      }
    }

    setDraggingDocId(null);
    setActiveDropStage(null);
    setDragOverDocId(null);
  };

  const handleCardDrop = (
    e: React.DragEvent,
    targetDocId: number,
    targetStage: WorkflowStage
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceDocId = Number(e.dataTransfer.getData("text/plain"));

    if (!sourceDocId || isNaN(sourceDocId) || sourceDocId === targetDocId) {
      return;
    }

    const sourceDoc = filteredDocuments.find((d) => d.id === sourceDocId);
    if (!sourceDoc) return;

    reorderDocuments(sourceDocId, targetDocId, targetStage);
    toast.success(`Reordered ${sourceDoc.referenceNo}`);

    setDraggingDocId(null);
    setActiveDropStage(null);
    setDragOverDocId(null);
  };

  // Determine width class for a board column based on adaptability settings
  const getColumnWidthClass = (stage: WorkflowStage, docCount: number) => {
    const isManuallyCollapsed = !!collapsedStages[stage];
    const isAutoCollapsed = autoFitToCards && docCount === 0;

    if (isManuallyCollapsed || isAutoCollapsed) {
      return "w-14 min-w-[56px] max-w-[56px] shrink-0";
    }

    switch (boardWidthMode) {
      case "compact":
        return "w-72 min-w-[288px] max-w-[300px] shrink-0";
      case "standard":
        return "w-84 min-w-[336px] max-w-[360px] shrink-0";
      case "wide":
        return "w-96 min-w-[384px] max-w-[420px] shrink-0";
      case "stretch":
      default:
        return "flex-1 min-w-[280px] max-w-none";
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-muted/15 dark:bg-[#0c0d10] overflow-hidden">
      {/* ─── Top Adaptability & Board Layout Controls Strip ───────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border dark:border-[#202227] bg-background/80 dark:bg-[#121316] px-4 py-2 backdrop-blur-xs text-xs">
        {/* Left: Auto-Fit Mode & Quick Stage Toggles */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoFitToCards((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors border ${
              autoFitToCards
                ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border-border"
            }`}
            title="When enabled, boards with 0 cards shrink to compact rails while card-filled boards expand"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto-fit boards to cards</span>
            <span
              className={`ml-1 text-[10px] px-1 py-0.2 rounded font-mono ${
                autoFitToCards ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
              }`}
            >
              {autoFitToCards ? "ON" : "OFF"}
            </span>
          </button>

          <span className="h-4 w-px bg-border mx-1" />

          {/* Quick Stage Card Count Indicators */}
          <div className="hidden sm:flex items-center gap-2 text-muted-foreground font-medium">
            {STAGES.map(({ stage, title, dot }) => {
              const count = stageDocs[stage]?.length || 0;
              return (
                <div key={stage} className="flex items-center gap-1 text-xs">
                  <span className={`h-2 w-2 rounded-full ${dot}`} />
                  <span className="font-mono font-bold text-foreground">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Board Width & Card Density Controls */}
        <div className="flex items-center gap-3">
          {/* Card Density Toggle */}
          <div className="flex items-center gap-1 bg-muted/50 rounded-md p-0.5 border border-border">
            <span className="px-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Density
            </span>
            <button
              onClick={() => setCardDensity("compact")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                cardDensity === "compact"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Compact: More cards fit on screen"
            >
              Compact
            </button>
            <button
              onClick={() => setCardDensity("standard")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                cardDensity === "standard"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Standard: Balanced metadata"
            >
              Standard
            </button>
            <button
              onClick={() => setCardDensity("detailed")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                cardDensity === "detailed"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Detailed: Full attributes & preview"
            >
              Detailed
            </button>
          </div>

          {/* Board Height Mode: Adaptive (Hug Cards) vs Full */}
          <div className="flex items-center gap-1 bg-muted/50 rounded-md p-0.5 border border-border">
            <span className="px-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Height
            </span>
            <button
              onClick={() => setBoardHeightMode("adaptive")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                boardHeightMode === "adaptive"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Adaptive: Column height automatically hugs cards"
            >
              Adaptive
            </button>
            <button
              onClick={() => setBoardHeightMode("full")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                boardHeightMode === "full"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Full: Columns stretch uniformly to full canvas"
            >
              Full
            </button>
          </div>

          {/* Board Width Mode Toggle */}
          <div className="hidden md:flex items-center gap-1 bg-muted/50 rounded-md p-0.5 border border-border">
            <span className="px-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Width
            </span>
            <button
              onClick={() => setBoardWidthMode("compact")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                boardWidthMode === "compact"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Compact width columns"
            >
              280px
            </button>
            <button
              onClick={() => setBoardWidthMode("standard")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                boardWidthMode === "standard"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Standard width columns"
            >
              340px
            </button>
            <button
              onClick={() => setBoardWidthMode("stretch")}
              className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                boardWidthMode === "stretch"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Stretch columns flexibly across canvas"
            >
              Stretch
            </button>
          </div>
        </div>
      </div>

      {/* ─── Main Kanban Canvas with Movable & Adaptive Columns ─────────────── */}
      <div className="flex-1 overflow-x-auto p-3 sm:p-4">
        <div
          className={`flex gap-3.5 ${
            boardHeightMode === "adaptive" ? "items-start min-h-full pb-8" : "h-full min-h-[500px]"
          }`}
        >
          {STAGES.map(({ stage, title, color, dot, badgeColor, dropBorder }) => {
            const docs = stageDocs[stage] || [];
            const isManuallyCollapsed = !!collapsedStages[stage];
            const isAutoCollapsed = autoFitToCards && docs.length === 0;
            const isCollapsed = isManuallyCollapsed || isAutoCollapsed;
            const isDropTarget = activeDropStage === stage;
            const widthClass = getColumnWidthClass(stage, docs.length);

            /* ─── Collapsed Board Pillar (0 cards or manually collapsed) ─── */
            if (isCollapsed) {
              return (
                <div
                  key={stage}
                  onDragOver={handleColumnDragOver}
                  onDragEnter={() => handleColumnDragEnter(stage)}
                  onDrop={(e) => handleColumnDrop(e, stage)}
                  onClick={() => toggleStageCollapse(stage)}
                  className={`flex flex-col items-center justify-between ${widthClass} ${
                    boardHeightMode === "adaptive" ? "min-h-[220px] self-start" : "h-full min-h-[500px]"
                  } rounded-xl border border-border border-t-4 ${color} bg-card/60 hover:bg-muted/40 cursor-pointer p-2 transition-all shadow-xs group select-none ${
                    isDropTarget ? "ring-2 ring-primary border-primary bg-primary/10" : ""
                  }`}
                  title={`${title} (${docs.length} cards) — Click to expand`}
                >
                  <div className="flex flex-col items-center gap-2 pt-1">
                    <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-mono font-bold text-muted-foreground">
                      {docs.length}
                    </span>
                  </div>

                  <div className="[writing-mode:vertical-lr] rotate-180 text-xs font-bold text-muted-foreground group-hover:text-foreground tracking-wider uppercase py-4 truncate">
                    {title}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStageCollapse(stage);
                    }}
                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    title="Expand Column"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            }

            /* ─── Expanded Adaptive Board Column ─────────────────────────── */
            return (
              <div
                key={stage}
                onDragOver={handleColumnDragOver}
                onDragEnter={() => handleColumnDragEnter(stage)}
                onDrop={(e) => handleColumnDrop(e, stage)}
                className={`flex flex-col ${widthClass} ${
                  boardHeightMode === "adaptive"
                    ? "h-fit max-h-[calc(100vh-210px)] self-start"
                    : "h-full min-h-[500px]"
                } rounded-xl border border-border border-t-4 ${color} bg-card/70 dark:bg-[#141519] backdrop-blur-xs shadow-xs transition-all duration-150 ${
                  isDropTarget ? `ring-2 ${dropBorder} shadow-md` : ""
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between border-b border-border/80 dark:border-[#22242a] p-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`h-2.5 w-2.5 rounded-full ${dot} shrink-0`} />
                    <h3 className="text-sm font-bold text-foreground truncate">{title}</h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-mono font-bold ${badgeColor}`}
                    >
                      {docs.length}
                    </span>
                    <button
                      onClick={() => toggleStageCollapse(stage)}
                      className="p-1 rounded text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors"
                      title="Collapse Column"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Cards List or Adaptive Drop Target */}
                <div
                  className={`overflow-y-auto p-2.5 space-y-2.5 ${
                    boardHeightMode === "adaptive"
                      ? "max-h-[calc(100vh-280px)]"
                      : "flex-1 min-h-[300px]"
                  }`}
                >
                  {docs.length === 0 ? (
                    <div
                      onDragOver={handleColumnDragOver}
                      onDragEnter={() => handleColumnDragEnter(stage)}
                      onDrop={(e) => handleColumnDrop(e, stage)}
                      className={`flex flex-col items-center justify-center border-2 border-dashed rounded-lg text-center p-4 transition-all ${
                        boardHeightMode === "adaptive" ? "h-28" : "h-48"
                      } ${
                        isDropTarget
                          ? "border-primary bg-primary/10 text-primary scale-[0.99]"
                          : "border-border/60 text-muted-foreground hover:border-primary/40 hover:bg-muted/30"
                      }`}
                    >
                      <ArrowDownToLine
                        className={`h-5 w-5 mb-1.5 transition-transform ${
                          isDropTarget ? "translate-y-1 text-primary animate-bounce" : "opacity-60"
                        }`}
                      />
                      <p className="text-xs font-bold">Drop documents here</p>
                      <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                        Move to {title.split("/")[0].trim()}
                      </p>
                    </div>
                  ) : (
                    docs.map((doc) => {
                      const isDraggingThis = draggingDocId === doc.id;
                      const isDragOverTarget = dragOverDocId === doc.id;

                      return (
                        <div
                          key={doc.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, doc)}
                          onDragEnd={handleDragEnd}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDragEnter={() => setDragOverDocId(doc.id)}
                          onDrop={(e) => handleCardDrop(e, doc.id, stage)}
                          onClick={() => openDocumentDrawer(doc)}
                          className={`group relative rounded-lg border bg-background transition-all shadow-2xs select-none ${
                            isDraggingThis
                              ? "opacity-40 ring-2 ring-primary/40 border-primary/50 rotate-1 scale-[0.98]"
                              : isDragOverTarget
                              ? "border-primary ring-2 ring-primary/30 shadow-md translate-y-0.5"
                              : "border-border hover:border-primary/40 hover:shadow-sm"
                          } ${cardDensity === "compact" ? "p-2" : cardDensity === "detailed" ? "p-3.5" : "p-3"}`}
                        >
                          {/* Top Row: Grip Handle, Ref, Type, Priority */}
                          <div className="flex items-center justify-between gap-1.5 mb-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <div
                                className="cursor-grab active:cursor-grabbing p-0.5 -ml-1 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors"
                                title="Drag to move or reorder"
                              >
                                <GripVertical className="h-3.5 w-3.5 shrink-0" />
                              </div>
                              {typeIcons[doc.type] || (
                                <GenericDocIcon size={14} className="text-muted-foreground shrink-0" />
                              )}
                              <span className="font-mono text-xs font-bold text-primary truncate">
                                {doc.referenceNo}
                              </span>
                            </div>

                            <span
                              className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase shrink-0 ${
                                doc.priority === "urgent"
                                  ? "bg-red-500/15 text-red-600 dark:text-red-400"
                                  : doc.priority === "high"
                                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                  : doc.priority === "medium"
                                  ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                                  : "bg-slate-500/15 text-slate-600 dark:text-slate-400"
                              }`}
                            >
                              {doc.priority}
                            </span>
                          </div>

                          {/* Title */}
                          <h4
                            className={`font-semibold text-foreground ${
                              cardDensity === "compact"
                                ? "text-xs line-clamp-1 mb-1"
                                : "text-sm line-clamp-2 mb-2"
                            }`}
                          >
                            {doc.title}
                          </h4>

                          {/* Detailed Density: Custom Attributes / Department */}
                          {cardDensity === "detailed" && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                              <span className="px-1.5 py-0.5 rounded bg-muted font-medium truncate max-w-[140px]">
                                {doc.departmentName}
                              </span>
                              {doc.signoffSteps.length > 0 && (
                                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                                  <span>
                                    {doc.signoffSteps.filter((s) => s.status === "completed").length}/
                                    {doc.signoffSteps.length} steps
                                  </span>
                                </span>
                              )}
                            </div>
                          )}

                          {/* Tags (standard & detailed) */}
                          {cardDensity !== "compact" && doc.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2">
                              {doc.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground font-medium"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Footer: Assignee & SLA Countdown */}
                          <div className="flex items-center justify-between border-t border-border/50 pt-1.5 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1.5 truncate max-w-[140px]">
                              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-bold text-primary">
                                {doc.assignee.name.slice(0, 2).toUpperCase()}
                              </div>
                              <span className="truncate font-medium text-xs">
                                {doc.assignee.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 font-mono text-[11px] font-medium shrink-0">
                              <Clock className="h-3 w-3 text-muted-foreground" />
                              <span>
                                {new Date(doc.slaDeadline).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </div>

                          {/* Quick Hover Action Buttons */}
                          <div className="absolute right-1.5 top-1.5 hidden group-hover:flex items-center gap-1 bg-background/95 rounded p-0.5 shadow-xs border border-border">
                            {doc.status !== "approved" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  quickApprove(doc.id);
                                }}
                                className="p-1 rounded hover:bg-emerald-500/15 text-emerald-600 transition-colors"
                                title="Quick Approve"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                            )}
                            {doc.status !== "rejected" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  quickReject(doc.id);
                                }}
                                className="p-1 rounded hover:bg-rose-500/15 text-rose-600 transition-colors"
                                title="Quick Reject"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
