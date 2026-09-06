"use client";

import React, { useState, useMemo } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  parseISO,
} from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
  X,
  GripVertical,
  PanelRightClose,
  PanelRightOpen,
  Search,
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
import type { WorkflowDocument, WorkflowStage, DocumentPriority } from "@/types/workflow";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

type CalendarDisplayMode = "month" | "week" | "day";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarView() {
  const {
    filteredDocuments,
    openDocumentDrawer,
    rescheduleDocument,
    quickApprove,
    quickReject,
  } = useWorkflow();

  // Navigation and view state
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [displayMode, setDisplayMode] = useState<CalendarDisplayMode>("month");
  const [isBacklogOpen, setIsBacklogOpen] = useState<boolean>(true);
  const [backlogSearch, setBacklogSearch] = useState<string>("");

  // Drag & drop state
  const [draggingDocId, setDraggingDocId] = useState<number | null>(null);
  const [dragOverDayStr, setDragOverDayStr] = useState<string | null>(null);

  // Modal state for days with many documents
  const [selectedDayForModal, setSelectedDayForModal] = useState<Date | null>(null);

  // Type Icons mapping
  const typeIcons: Record<string, React.ReactNode> = {
    invoice: <InvoiceIcon size={14} className="text-emerald-500 shrink-0" />,
    contract: <ContractIcon size={14} className="text-indigo-500 shrink-0" />,
    compliance_approval: <ComplianceIcon size={14} className="text-cyan-500 shrink-0" />,
    offer_letter: <OfferLetterIcon size={14} className="text-amber-500 shrink-0" />,
    purchase_order: <PurchaseOrderIcon size={14} className="text-blue-500 shrink-0" />,
    nda: <ContractIcon size={14} className="text-violet-500 shrink-0" />,
  };

  // Priority color accents
  const priorityBorderColors: Record<DocumentPriority, string> = {
    urgent: "border-l-rose-500 bg-rose-500/5 hover:bg-rose-500/10",
    high: "border-l-amber-500 bg-amber-500/5 hover:bg-amber-500/10",
    medium: "border-l-blue-500 bg-blue-500/5 hover:bg-blue-500/10",
    low: "border-l-slate-400 bg-slate-500/5 hover:bg-slate-500/10",
  };

  // Stage dot colors
  const stageDotColors: Record<WorkflowStage, string> = {
    draft: "bg-slate-400",
    pending: "bg-amber-500",
    in_review: "bg-amber-500",
    approved: "bg-emerald-500",
    rejected: "bg-rose-500",
    awaiting_revision: "bg-rose-500",
  };

  // Navigation handlers
  const handlePrev = () => {
    if (displayMode === "month") {
      setCurrentDate((prev) => subMonths(prev, 1));
    } else if (displayMode === "week") {
      setCurrentDate((prev) => subWeeks(prev, 1));
    } else {
      setCurrentDate((prev) => subDays(prev, 1));
    }
  };

  const handleNext = () => {
    if (displayMode === "month") {
      setCurrentDate((prev) => addMonths(prev, 1));
    } else if (displayMode === "week") {
      setCurrentDate((prev) => addWeeks(prev, 1));
    } else {
      setCurrentDate((prev) => addDays(prev, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Month interval calculation
  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentDate]);

  // Week interval calculation
  const weekDays = useMemo(() => {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: weekStart, end: weekEnd });
  }, [currentDate]);

  // Map documents by deadline date (YYYY-MM-DD)
  const docsByDay = useMemo(() => {
    const map: Record<string, WorkflowDocument[]> = {};
    filteredDocuments.forEach((doc) => {
      try {
        const deadlineDate = doc.slaDeadline ? parseISO(doc.slaDeadline) : null;
        if (deadlineDate && !isNaN(deadlineDate.getTime())) {
          const key = format(deadlineDate, "yyyy-MM-dd");
          if (!map[key]) map[key] = [];
          map[key].push(doc);
        }
      } catch {
        // Safe fallback for unparseable dates
      }
    });
    return map;
  }, [filteredDocuments]);

  // SLA Summary statistics
  const slaStats = useMemo(() => {
    let onTrack = 0;
    let atRisk = 0;
    let breached = 0;
    const now = Date.now();

    filteredDocuments.forEach((doc) => {
      const deadline = doc.slaDeadline ? new Date(doc.slaDeadline).getTime() : 0;
      if (deadline > 0) {
        const diffHours = (deadline - now) / (1000 * 3600);
        if (diffHours < 0) breached++;
        else if (diffHours <= 24) atRisk++;
        else onTrack++;
      } else {
        onTrack++;
      }
    });

    return { onTrack, atRisk, breached };
  }, [filteredDocuments]);

  // Filtered Backlog items
  const backlogDocs = useMemo(() => {
    return filteredDocuments.filter((d) => {
      if (!backlogSearch.trim()) return true;
      const q = backlogSearch.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.referenceNo.toLowerCase().includes(q) ||
        d.assignee.name.toLowerCase().includes(q) ||
        d.departmentName.toLowerCase().includes(q)
      );
    });
  }, [filteredDocuments, backlogSearch]);

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, doc: WorkflowDocument) => {
    e.dataTransfer.setData("text/plain", doc.id.toString());
    e.dataTransfer.effectAllowed = "move";
    setDraggingDocId(doc.id);
  };

  const handleDragEnd = () => {
    setDraggingDocId(null);
    setDragOverDayStr(null);
  };

  const handleDayDragOver = (e: React.DragEvent, dayStr: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverDayStr !== dayStr) {
      setDragOverDayStr(dayStr);
    }
  };

  const handleDayDrop = (e: React.DragEvent, targetDay: Date) => {
    e.preventDefault();
    e.stopPropagation();
    const docIdStr = e.dataTransfer.getData("text/plain");
    const docId = Number(docIdStr);

    if (isNaN(docId) || docId <= 0) return;

    const sourceDoc = filteredDocuments.find((d) => d.id === docId);
    if (!sourceDoc) return;

    // Set deadline to 17:00 on the target day
    const newDate = new Date(targetDay);
    newDate.setHours(17, 0, 0, 0);
    const newDeadlineISO = newDate.toISOString();

    rescheduleDocument(docId, newDeadlineISO);
    toast.success(
      `Rescheduled ${sourceDoc.referenceNo} to ${format(targetDay, "MMM d, yyyy")}`
    );

    setDraggingDocId(null);
    setDragOverDayStr(null);
  };

  // Header period title
  const periodTitle = useMemo(() => {
    if (displayMode === "month") {
      return format(currentDate, "MMMM yyyy");
    } else if (displayMode === "week") {
      const wStart = startOfWeek(currentDate, { weekStartsOn: 0 });
      const wEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
      return `${format(wStart, "MMM d")} – ${format(wEnd, "MMM d, yyyy")}`;
    } else {
      return format(currentDate, "EEEE, MMMM d, yyyy");
    }
  }, [currentDate, displayMode]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-muted/15 dark:bg-[#0c0d10] overflow-hidden">
      {/* ─── Top Calendar Navigation & Control Strip (ClickUp Inspired) ─────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border dark:border-[#202227] bg-background/80 dark:bg-[#121316] px-4 py-2.5 backdrop-blur-xs text-xs">
        {/* Left: Navigation Buttons & Date Title */}
        <div className="flex items-center gap-2">
          {/* Today Button */}
          <button
            onClick={handleToday}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-background hover:bg-muted font-semibold text-foreground transition-colors shadow-2xs"
            title="Jump to Today"
          >
            <CalendarDays className="h-3.5 w-3.5 text-primary" />
            <span>Today</span>
          </button>

          {/* Prev / Next Arrows */}
          <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5">
            <button
              onClick={handlePrev}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
              title="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={handleNext}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
              title="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Current Period Title */}
          <h2 className="text-sm sm:text-base font-bold text-foreground px-1 truncate">
            {periodTitle}
          </h2>

          {/* SLA Quick Status Indicators */}
          <div className="hidden lg:flex items-center gap-2 ml-3 pl-3 border-l border-border text-muted-foreground font-medium">
            <span className="flex items-center gap-1" title="Documents on track">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-mono font-bold text-foreground">{slaStats.onTrack}</span>
              <span className="text-[11px]">On Track</span>
            </span>
            {slaStats.atRisk > 0 && (
              <span className="flex items-center gap-1" title="Documents at risk (<24h)">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {slaStats.atRisk}
                </span>
                <span className="text-[11px]">At Risk</span>
              </span>
            )}
            {slaStats.breached > 0 && (
              <span className="flex items-center gap-1" title="Documents breached SLA">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                  {slaStats.breached}
                </span>
                <span className="text-[11px]">Breached</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: View Mode Switcher (Month / Week / Day) & Backlog Drawer Toggle */}
        <div className="flex items-center gap-2">
          {/* Segmented View Mode Switcher */}
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-muted/50 p-0.5">
            <button
              onClick={() => setDisplayMode("month")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                displayMode === "month"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setDisplayMode("week")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                displayMode === "week"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setDisplayMode("day")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                displayMode === "day"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Day
            </button>
          </div>

          {/* ClickUp-style Unscheduled / Backlog Tray Toggle */}
          <button
            onClick={() => setIsBacklogOpen(!isBacklogOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors ${
              isBacklogOpen
                ? "bg-primary text-primary-foreground border-primary font-semibold shadow-2xs"
                : "bg-background text-muted-foreground hover:text-foreground hover:bg-muted border-border font-medium"
            }`}
            title="Toggle Unscheduled & Document Queue Sidebar"
          >
            {isBacklogOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Backlog</span>
            <span
              className={`rounded px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                isBacklogOpen
                  ? "bg-white/20 text-white"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {filteredDocuments.length}
            </span>
          </button>
        </div>
      </div>

      {/* ─── Main Content Canvas: Calendar Grid + Backlog Sidebar ──────────── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Calendar Main Grid Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* ═══ MONTH VIEW ══════════════════════════════════════════════════ */}
          {displayMode === "month" && (
            <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4">
              {/* Day of Week Headers */}
              <div className="grid grid-cols-7 border-b border-border/80 dark:border-[#22242a] pb-2 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {WEEKDAYS.map((dayName) => (
                  <div key={dayName} className="py-1">
                    {dayName}
                  </div>
                ))}
              </div>

              {/* Day Cells Grid */}
              <div className="flex-1 grid grid-cols-7 auto-rows-fr gap-1.5 sm:gap-2 pt-2 min-h-[540px]">
                {monthDays.map((day) => {
                  const dayKey = format(day, "yyyy-MM-dd");
                  const docsOnDay = docsByDay[dayKey] || [];
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isCurrentDay = isToday(day);
                  const isDragTarget = dragOverDayStr === dayKey;

                  return (
                    <div
                      key={dayKey}
                      onDragOver={(e) => handleDayDragOver(e, dayKey)}
                      onDragLeave={() => {
                        if (dragOverDayStr === dayKey) setDragOverDayStr(null);
                      }}
                      onDrop={(e) => handleDayDrop(e, day)}
                      className={`group relative flex flex-col rounded-lg border transition-all p-1.5 sm:p-2 min-h-[90px] sm:min-h-[110px] select-none ${
                        isDragTarget
                          ? "ring-2 ring-primary border-primary bg-primary/10 shadow-md scale-[0.99]"
                          : isCurrentDay
                          ? "border-primary/50 bg-primary/5 dark:bg-primary/10 shadow-2xs"
                          : isCurrentMonth
                          ? "border-border/80 bg-card/60 hover:bg-card hover:border-border dark:bg-[#141519]/80"
                          : "border-border/30 bg-muted/10 opacity-50 dark:bg-[#0f1013]/40"
                      }`}
                    >
                      {/* Day Cell Header: Day Number & Card Count Badge */}
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`flex items-center justify-center text-xs font-bold ${
                            isCurrentDay
                              ? "h-5 w-5 rounded-full bg-primary text-primary-foreground shadow-xs font-mono"
                              : isCurrentMonth
                              ? "text-foreground font-semibold"
                              : "text-muted-foreground"
                          }`}
                        >
                          {format(day, "d")}
                        </span>

                        {docsOnDay.length > 0 && (
                          <span className="rounded-full bg-muted/80 px-1.5 py-0.2 text-[10px] font-mono font-bold text-muted-foreground">
                            {docsOnDay.length}
                          </span>
                        )}
                      </div>

                      {/* Documents Cards in Day Cell (Max 3 visible) */}
                      <div className="flex-1 space-y-1 overflow-hidden">
                        {docsOnDay.slice(0, 3).map((doc) => {
                          const isDraggingThis = draggingDocId === doc.id;

                          return (
                            <div
                              key={doc.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, doc)}
                              onDragEnd={handleDragEnd}
                              onClick={() => openDocumentDrawer(doc)}
                              className={`group/card relative flex items-center justify-between gap-1 rounded border-l-3 px-1.5 py-1 text-[11px] cursor-pointer transition-all shadow-2xs ${
                                priorityBorderColors[doc.priority]
                              } ${
                                isDraggingThis
                                  ? "opacity-30 ring-1 ring-primary"
                                  : "border-border bg-background dark:bg-[#181a20] hover:border-primary/40 hover:shadow-xs"
                              }`}
                              title={`${doc.referenceNo}: ${doc.title} (${doc.status})`}
                            >
                              <div className="flex items-center gap-1 min-w-0">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                    stageDotColors[doc.status]
                                  }`}
                                />
                                <span className="font-mono font-bold text-primary truncate max-w-[55px] sm:max-w-[70px]">
                                  {doc.referenceNo}
                                </span>
                                <span className="font-medium text-foreground truncate hidden md:inline max-w-[80px]">
                                  {doc.title}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <div className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/10 text-[8px] font-bold text-primary">
                                  {doc.assignee.name.slice(0, 2).toUpperCase()}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* "+ N more" button when more than 3 documents */}
                        {docsOnDay.length > 3 && (
                          <button
                            onClick={() => setSelectedDayForModal(day)}
                            className="w-full text-left px-1.5 py-0.5 rounded text-[10px] font-bold text-primary hover:bg-primary/10 transition-colors"
                          >
                            + {docsOnDay.length - 3} more docs…
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ═══ WEEK VIEW ═══════════════════════════════════════════════════ */}
          {displayMode === "week" && (
            <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4">
              <div className="grid grid-cols-7 gap-2.5 h-full min-h-[540px]">
                {weekDays.map((day) => {
                  const dayKey = format(day, "yyyy-MM-dd");
                  const docsOnDay = docsByDay[dayKey] || [];
                  const isCurrentDay = isToday(day);
                  const isDragTarget = dragOverDayStr === dayKey;

                  return (
                    <div
                      key={dayKey}
                      onDragOver={(e) => handleDayDragOver(e, dayKey)}
                      onDragLeave={() => {
                        if (dragOverDayStr === dayKey) setDragOverDayStr(null);
                      }}
                      onDrop={(e) => handleDayDrop(e, day)}
                      className={`flex flex-col rounded-xl border bg-card/70 dark:bg-[#141519] transition-all p-2.5 shadow-2xs ${
                        isDragTarget
                          ? "ring-2 ring-primary border-primary bg-primary/10"
                          : isCurrentDay
                          ? "border-primary/60 shadow-xs"
                          : "border-border"
                      }`}
                    >
                      {/* Week Day Header */}
                      <div className="flex items-center justify-between border-b border-border/80 pb-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-muted-foreground uppercase">
                            {format(day, "EEE")}
                          </span>
                          <span
                            className={`flex items-center justify-center text-xs font-bold ${
                              isCurrentDay
                                ? "h-5 w-5 rounded-full bg-primary text-primary-foreground font-mono"
                                : "text-foreground font-semibold"
                            }`}
                          >
                            {format(day, "d")}
                          </span>
                        </div>
                        <span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] font-mono font-bold text-muted-foreground">
                          {docsOnDay.length}
                        </span>
                      </div>

                      {/* Document Cards List */}
                      <div className="flex-1 overflow-y-auto space-y-2">
                        {docsOnDay.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-24 border border-dashed rounded-lg text-muted-foreground/60 text-[11px] p-2 text-center">
                            <span>No deadlines</span>
                          </div>
                        ) : (
                          docsOnDay.map((doc) => {
                            const isDraggingThis = draggingDocId === doc.id;

                            return (
                              <div
                                key={doc.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, doc)}
                                onDragEnd={handleDragEnd}
                                onClick={() => openDocumentDrawer(doc)}
                                className={`group relative rounded-lg border-l-4 p-2.5 bg-background dark:bg-[#181a20] border-border transition-all shadow-2xs cursor-pointer select-none ${
                                  priorityBorderColors[doc.priority]
                                } ${
                                  isDraggingThis
                                    ? "opacity-30 ring-2 ring-primary"
                                    : "hover:border-primary/40 hover:shadow-xs"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <div className="flex items-center gap-1 min-w-0">
                                    {typeIcons[doc.type] || (
                                      <GenericDocIcon size={12} className="text-muted-foreground" />
                                    )}
                                    <span className="font-mono text-xs font-bold text-primary truncate">
                                      {doc.referenceNo}
                                    </span>
                                  </div>
                                  <span
                                    className={`h-2 w-2 rounded-full shrink-0 ${
                                      stageDotColors[doc.status]
                                    }`}
                                  />
                                </div>

                                <p className="text-xs font-medium text-foreground line-clamp-2 mb-2">
                                  {doc.title}
                                </p>

                                <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10px] text-muted-foreground">
                                  <span className="truncate max-w-[90px]">
                                    {doc.departmentName}
                                  </span>
                                  <span className="font-medium text-foreground">
                                    {doc.assignee.name.split(" ")[0]}
                                  </span>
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
          )}

          {/* ═══ DAY VIEW ════════════════════════════════════════════════════ */}
          {displayMode === "day" && (
            <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-5 max-w-4xl mx-auto w-full">
              {/* Day Header Summary Banner */}
              <div className="rounded-xl border border-border bg-card/80 dark:bg-[#141519] p-4 mb-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Agenda For
                    </span>
                    <h3 className="text-lg font-bold text-foreground">
                      {format(currentDate, "EEEE, MMMM d, yyyy")}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-bold font-mono">
                      {(docsByDay[format(currentDate, "yyyy-MM-dd")] || []).length} Scheduled Docs
                    </span>
                  </div>
                </div>
              </div>

              {/* Day Documents List */}
              <div className="space-y-2.5">
                {(docsByDay[format(currentDate, "yyyy-MM-dd")] || []).length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed rounded-xl text-center p-6 text-muted-foreground">
                    <CalendarDays className="h-10 w-10 mb-3 text-muted-foreground/40" />
                    <h4 className="text-sm font-bold text-foreground">
                      No documents scheduled for this date
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                      Drag documents from the Backlog tray on the right to schedule their SLA deadline on this day.
                    </p>
                  </div>
                ) : (
                  (docsByDay[format(currentDate, "yyyy-MM-dd")] || []).map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => openDocumentDrawer(doc)}
                      className={`group flex items-center justify-between gap-3 rounded-xl border p-3.5 bg-card hover:bg-muted/40 transition-all cursor-pointer shadow-2xs border-l-4 ${
                        priorityBorderColors[doc.priority]
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {typeIcons[doc.type] || (
                          <GenericDocIcon size={16} className="text-muted-foreground shrink-0" />
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-mono text-xs font-bold text-primary">
                              {doc.referenceNo}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.2 text-[10px] font-bold uppercase ${
                                doc.status === "approved"
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : doc.status === "rejected" || doc.status === "awaiting_revision"
                                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              {doc.status.replace(/_/g, " ")}
                            </span>
                          </div>
                          <h4 className="text-sm font-semibold text-foreground truncate">
                            {doc.title}
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right hidden sm:block">
                          <span className="block text-xs font-medium text-foreground">
                            {doc.assignee.name}
                          </span>
                          <span className="block text-[11px] text-muted-foreground">
                            {doc.departmentName}
                          </span>
                        </div>

                        {/* Quick hover actions */}
                        <div className="flex items-center gap-1">
                          {doc.status !== "approved" && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                quickApprove(doc.id);
                              }}
                              className="p-1.5 rounded hover:bg-emerald-500/15 text-emerald-600 transition-colors"
                              title="Quick Approve"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                          {doc.status !== "rejected" && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                quickReject(doc.id);
                              }}
                              className="p-1.5 rounded hover:bg-rose-500/15 text-rose-600 transition-colors"
                              title="Quick Reject"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* ─── ClickUp-Style Unscheduled / Backlog Tray (Slide-out Sidebar) ─── */}
        {isBacklogOpen && (
          <aside className="w-80 border-l border-border dark:border-[#202227] bg-card/70 dark:bg-[#121316] flex flex-col min-h-0 shrink-0 shadow-xs">
            {/* Tray Header */}
            <div className="p-3 border-b border-border/80 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Document Backlog
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Drag any document onto the calendar to reschedule
                </p>
              </div>

              <button
                onClick={() => setIsBacklogOpen(false)}
                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Close Backlog Sidebar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Backlog Search */}
            <div className="p-2.5 border-b border-border/60">
              <div className="relative flex items-center">
                <Search className="absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search backlog…"
                  value={backlogSearch}
                  onChange={(e) => setBacklogSearch(e.target.value)}
                  className="h-7.5 w-full rounded-md border border-input bg-background/80 pl-8 pr-2.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>

            {/* Backlog Document Cards List */}
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {backlogDocs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  No matching documents found
                </div>
              ) : (
                backlogDocs.map((doc) => {
                  const isDraggingThis = draggingDocId === doc.id;

                  return (
                    <div
                      key={doc.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, doc)}
                      onDragEnd={handleDragEnd}
                      onClick={() => openDocumentDrawer(doc)}
                      className={`group relative rounded-lg border bg-background dark:bg-[#16171d] p-2.5 transition-all shadow-2xs cursor-grab active:cursor-grabbing border-l-4 ${
                        priorityBorderColors[doc.priority]
                      } ${
                        isDraggingThis
                          ? "opacity-30 ring-2 ring-primary"
                          : "hover:border-primary/40 hover:shadow-xs"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <GripVertical className="h-3 w-3 text-muted-foreground/50 shrink-0" />
                          <span className="font-mono text-xs font-bold text-primary truncate">
                            {doc.referenceNo}
                          </span>
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                            doc.priority === "urgent"
                              ? "bg-red-500/15 text-red-600 dark:text-red-400"
                              : doc.priority === "high"
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              : "bg-slate-500/15 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {doc.priority}
                        </span>
                      </div>

                      <h4 className="text-xs font-semibold text-foreground line-clamp-1 mb-1.5">
                        {doc.title}
                      </h4>

                      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                        <span className="truncate max-w-[120px]">{doc.assignee.name}</span>
                        <div className="flex items-center gap-1 font-mono text-[10px]">
                          <Clock className="h-2.5 w-2.5" />
                          <span>
                            {doc.slaDeadline
                              ? format(new Date(doc.slaDeadline), "MMM d")
                              : "No SLA"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}
      </div>

      {/* ─── Modal for Days With Multiple Documents ───────────────────────── */}
      {selectedDayForModal && (
        <Dialog
          open={!!selectedDayForModal}
          onOpenChange={(open) => {
            if (!open) setSelectedDayForModal(null);
          }}
        >
          <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <span>Documents Due on {format(selectedDayForModal, "MMMM d, yyyy")}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Click any document to inspect details or sign-off steps.
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-2 py-2 pr-1">
              {(docsByDay[format(selectedDayForModal, "yyyy-MM-dd")] || []).map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => {
                    setSelectedDayForModal(null);
                    openDocumentDrawer(doc);
                  }}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-all border-l-4 ${
                    priorityBorderColors[doc.priority]
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="font-mono text-xs font-bold text-primary">
                        {doc.referenceNo}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground">
                        • {doc.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-foreground truncate">{doc.title}</p>
                  </div>

                  <div className="text-right shrink-0 text-xs">
                    <span className="font-medium text-foreground block">{doc.assignee.name}</span>
                    <span className="text-[11px] text-muted-foreground block">
                      {doc.departmentName}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
