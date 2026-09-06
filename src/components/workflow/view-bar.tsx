"use client";

import React, { useMemo } from "react";
import {
  Kanban,
  List,
  Calendar,
  CalendarDays,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  User,
  AlertCircle,
  Clock,
  Tag,
  Search,
  CheckCircle2,
  Building,
  Layers,
} from "lucide-react";
import { useWorkflow } from "./workflow-context";
import { useOrgBranding } from "@/components/layout/org-theme-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export function ViewBar() {
  const { name: orgName } = useOrgBranding();
  const {
    activeWorkspace,
    departments,
    documents,
    activeDepartmentId,
    setActiveDepartmentId,
    activeQueueId,
    setActiveQueueId,
    viewMode,
    setViewMode,
    isDenseMode,
    setIsDenseMode,
    filters,
    updateFilter,
    resetFilters,
    filteredDocuments,
  } = useWorkflow();

  const availableAssignees = useMemo(() => {
    const map = new Map<number, { id: number; name: string; role?: string }>();
    documents.forEach((d) => {
      if (d.assignee && d.assignee.id) {
        map.set(d.assignee.id, {
          id: d.assignee.id,
          name: d.assignee.name,
          role: d.assignee.role,
        });
      }
    });
    return Array.from(map.values());
  }, [documents]);

  // Find active department and queue names
  const activeDept = departments.find((d) => d.id === activeDepartmentId);
  const activeQueue = activeDept?.queues.find((q) => q.id === activeQueueId);

  // Check if any filter is active
  const hasActiveFilters =
    filters.searchQuery !== "" ||
    filters.assigneeId !== "all" ||
    filters.documentType !== "all" ||
    filters.priority !== "all" ||
    filters.slaStatus !== "all" ||
    filters.dateRange !== "all" ||
    activeDepartmentId !== "all" ||
    activeQueueId !== "all";

  return (
    <div className="flex flex-col gap-2.5 border-b border-border bg-background/60 p-3 pb-3 backdrop-blur-xs">
      {/* ─── Top Row: Breadcrumbs & View Toggle Tabs ─────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Breadcrumb Path */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
          <button
            onClick={() => {
              setActiveDepartmentId("all");
              setActiveQueueId("all");
            }}
            className="hover:text-foreground transition-colors flex items-center gap-1.5"
          >
            <Building className="h-4 w-4 text-primary" />
            <span className="font-semibold">{activeWorkspace?.name || orgName || "PTrail Registry"}</span>
          </button>

          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />

          {activeDept ? (
            <button
              onClick={() => setActiveQueueId("all")}
              className={`hover:text-foreground transition-colors ${
                activeQueue ? "" : "text-foreground font-bold"
              }`}
            >
              {activeDept.name}
            </button>
          ) : (
            <span className="text-foreground font-bold">All Departments</span>
          )}

          {activeQueue && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
              <span className="text-foreground font-bold flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" />
                {activeQueue.name}
              </span>
            </>
          )}

          <span className="ml-2 rounded-full bg-muted px-2.5 py-0.5 text-xs font-mono font-bold text-muted-foreground">
            {filteredDocuments.length} documents
          </span>
        </nav>

        {/* View Toggle Tabs (List, Kanban, Timeline) */}
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-all ${
              viewMode === "list"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="h-4 w-4" />
            <span>List</span>
          </button>

          <button
            onClick={() => setViewMode("kanban")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-all ${
              viewMode === "kanban"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Kanban className="h-4 w-4" />
            <span>Kanban</span>
          </button>

          <button
            onClick={() => setViewMode("calendar")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-all ${
              viewMode === "calendar"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Calendar</span>
          </button>

          <button
            onClick={() => setViewMode("timeline")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-all ${
              viewMode === "timeline"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Timeline</span>
          </button>
        </div>
      </div>

      {/* ─── Bottom Row: Inline Filters, Search, Density Toggle ───────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Search */}
          <div className="relative flex items-center">
            <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter title or ref…"
              value={filters.searchQuery}
              onChange={(e) => updateFilter("searchQuery", e.target.value)}
              className="h-8.5 w-40 sm:w-52 rounded-md border border-input bg-background/80 pl-8.5 pr-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Assignee Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`flex h-8.5 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${
                filters.assigneeId !== "all"
                  ? "border-primary/50 bg-primary/10 text-primary font-semibold"
                  : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>
                {filters.assigneeId === "all"
                  ? "Assignee"
                  : filters.assigneeId === "me"
                  ? "Assigned to Me"
                  : "Assignee: Selected"}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60 max-h-72 overflow-y-auto">
              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Filter by Approver
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={() => updateFilter("assigneeId", "all")} className="text-sm">
                All Approvers
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("assigneeId", "me")} className="text-sm font-semibold">
                Assigned to Me
              </DropdownMenuItem>
              {availableAssignees.length > 0 && <DropdownMenuSeparator />}
              {availableAssignees.map((u) => (
                <DropdownMenuItem
                  key={u.id}
                  onClick={() => updateFilter("assigneeId", String(u.id))}
                  className="text-sm cursor-pointer"
                >
                  <span className="truncate">{u.name}</span>
                  {u.role && (
                    <span className="ml-1 text-xs text-muted-foreground">({u.role})</span>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Status Filter — visible in List and Calendar views */}
          {(viewMode === "list" || viewMode === "calendar") && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={`flex h-8.5 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${
                  filters.statusFilter && filters.statusFilter !== "all"
                    ? "border-primary/50 bg-primary/10 text-primary font-semibold"
                    : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {!filters.statusFilter || filters.statusFilter === "all"
                    ? "Status"
                    : filters.statusFilter === "pending"
                    ? "In Review"
                    : filters.statusFilter === "awaiting_revision"
                    ? "Needs Revision"
                    : filters.statusFilter.toUpperCase()}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Workflow Status
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={() => updateFilter("statusFilter", "all")} className="text-sm">
                  All Statuses
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => updateFilter("statusFilter", "pending")} className="text-sm text-amber-500 font-semibold">
                  In Review / Pending
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => updateFilter("statusFilter", "draft")} className="text-sm text-slate-500 font-semibold">
                  Draft Documents
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => updateFilter("statusFilter", "awaiting_revision")} className="text-sm text-rose-500 font-semibold">
                  Needs Revision
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => updateFilter("statusFilter", "approved")} className="text-sm text-emerald-500 font-semibold">
                  Approved & Cleared
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Document Classification / Type Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`flex h-8.5 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${
                filters.documentType !== "all"
                  ? "border-primary/50 bg-primary/10 text-primary font-semibold"
                  : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span>
                {filters.documentType === "all"
                  ? "Classification"
                  : filters.documentType.replace(/_/g, " ").toUpperCase()}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Document Classification
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "all")} className="text-sm">
                All Classifications
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "invoice")} className="text-sm">
                Invoices & Financials
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "contract")} className="text-sm">
                Vendor & Service Contracts
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "purchase_order")} className="text-sm">
                Purchase Orders & Requisitions
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "compliance_approval")} className="text-sm">
                Audit & Compliance Filings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "offer_letter")} className="text-sm">
                Staff & Offer Letters
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "clinical_report")} className="text-sm">
                Operational & Incident Reports
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "directive")} className="text-sm">
                Executive Directives & Circulars
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("documentType", "scanned_mail")} className="text-sm">
                External Scanned Ingestion
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Priority Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`flex h-8.5 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${
                filters.priority !== "all"
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                  : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              <span>
                {filters.priority === "all"
                  ? "Priority"
                  : filters.priority.toUpperCase()}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Priority Level
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={() => updateFilter("priority", "all")} className="text-sm">
                All Priorities
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("priority", "urgent")} className="text-sm text-red-500 font-bold">
                Urgent
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("priority", "high")} className="text-sm text-amber-500 font-bold">
                High
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("priority", "medium")} className="text-sm text-blue-500 font-semibold">
                Medium
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("priority", "low")} className="text-sm text-muted-foreground">
                Low
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* SLA Status Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`flex h-8.5 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${
                filters.slaStatus !== "all"
                  ? "border-primary/50 bg-primary/10 text-primary font-semibold"
                  : "border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {filters.slaStatus === "all"
                  ? "SLA Status"
                  : filters.slaStatus.replace(/_/g, " ").toUpperCase()}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                SLA Compliance
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={() => updateFilter("slaStatus", "all")} className="text-sm">
                All SLAs
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("slaStatus", "on_track")} className="text-sm text-emerald-500 font-semibold">
                On Track
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("slaStatus", "at_risk")} className="text-sm text-amber-500 font-bold">
                At Risk (&lt;24h)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateFilter("slaStatus", "breached")} className="text-sm text-red-500 font-bold">
                Breached SLA
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex h-8.5 items-center gap-1.5 rounded-md px-2.5 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold transition-colors"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Right side controls: Group By & Density Toggle (visible in List View) */}
        {viewMode === "list" && (
          <div className="flex items-center gap-2">
            {/* Group By Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex h-8.5 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground font-medium transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Group: {filters.groupBy === "status" ? "Stage" : filters.groupBy}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Group Sections By
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={() => updateFilter("groupBy", "status")} className="text-sm">
                  Workflow Stage / Status
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => updateFilter("groupBy", "priority")} className="text-sm">
                  Priority Level
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => updateFilter("groupBy", "department")} className="text-sm">
                  Department
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* High-Density Row Mode Toggle */}
            <button
              onClick={() => setIsDenseMode(!isDenseMode)}
              className={`flex h-8.5 items-center gap-1.5 rounded-md border border-input px-3 text-sm transition-colors ${
                isDenseMode ? "bg-muted font-semibold text-foreground" : "bg-background text-muted-foreground hover:bg-muted font-medium"
              }`}
              title="Toggle compact row density (36px vs 44px)"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isDenseMode ? "Compact" : "Comfortable"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
