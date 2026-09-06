"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth-context";
import { useOrgBranding } from "@/components/layout/org-theme-provider";
import { useWorkflow } from "@/components/workflow/workflow-context";
import {
  Home,
  Calendar,
  Sparkles,
  Users,
  Brain,
  LayoutDashboard,
  ShieldCheck,
  FileText,
  FileUp,
  UserPlus,
  Settings,
  PanelLeftClose,
  Check,
  Plus,
  Inbox,
  Clock,
  RotateCcw,
  Layers,
  FilePlus,
  Bot,
  Workflow,
  Stamp,
  Briefcase,
  Sun,
  Moon,
  Laptop,
  LogOut,
  ChevronDown,
  ChevronRight,
  Landmark,
  Cpu,
  Banknote,
  Scale,
  ShoppingCart,
  FolderArchive,
  Building2,
  Wrench,
  Stethoscope,
  HeartPulse,
  Pill,
  FlaskConical,
  FileSpreadsheet,
  Receipt,
  FileSignature,
  ListFilter,
  Cloud,
} from "lucide-react";

// Tailored Lucide icons for institutional & enterprise departments
function getDepartmentIcon(code: string, name: string) {
  const normalizedCode = (code || "").toUpperCase();
  const normalizedName = (name || "").toLowerCase();

  if (normalizedCode === "EXEC" || normalizedName.includes("executive")) {
    return <Landmark className="h-4 w-4 shrink-0 text-purple-500" />;
  }
  if (
    normalizedCode === "ICT" ||
    normalizedCode === "IT" ||
    normalizedName.includes("information") ||
    normalizedName.includes("tech")
  ) {
    return <Cpu className="h-4 w-4 shrink-0 text-indigo-500" />;
  }
  if (
    normalizedCode === "FIN" ||
    normalizedName.includes("finance") ||
    normalizedName.includes("account")
  ) {
    return <Banknote className="h-4 w-4 shrink-0 text-emerald-500" />;
  }
  if (
    normalizedCode === "HR" ||
    normalizedName.includes("human resource") ||
    normalizedName.includes("people")
  ) {
    return <Users className="h-4 w-4 shrink-0 text-pink-500" />;
  }
  if (
    normalizedCode === "LEG" ||
    normalizedName.includes("legal") ||
    normalizedName.includes("compliance")
  ) {
    return <Scale className="h-4 w-4 shrink-0 text-blue-500" />;
  }
  if (
    normalizedCode === "PROC" ||
    normalizedName.includes("procurement") ||
    normalizedName.includes("supply")
  ) {
    return <ShoppingCart className="h-4 w-4 shrink-0 text-amber-500" />;
  }
  if (
    normalizedCode === "REC" ||
    normalizedName.includes("record") ||
    normalizedName.includes("archive")
  ) {
    return <FolderArchive className="h-4 w-4 shrink-0 text-teal-500" />;
  }
  if (
    normalizedCode === "ADMIN" ||
    normalizedName.includes("administration")
  ) {
    return <Building2 className="h-4 w-4 shrink-0 text-slate-500" />;
  }
  if (
    normalizedCode === "MAINT" ||
    normalizedName.includes("maintenance") ||
    normalizedName.includes("facilities") ||
    normalizedName.includes("estate")
  ) {
    return <Wrench className="h-4 w-4 shrink-0 text-orange-500" />;
  }
  if (normalizedCode === "NUR" || normalizedName.includes("nurs")) {
    return <HeartPulse className="h-4 w-4 shrink-0 text-rose-500" />;
  }
  if (
    normalizedCode === "MED" ||
    normalizedName.includes("medical") ||
    normalizedName.includes("clinic") ||
    normalizedCode === "CL"
  ) {
    return <Stethoscope className="h-4 w-4 shrink-0 text-red-500" />;
  }
  if (
    normalizedCode === "PHR" ||
    normalizedCode === "PH" ||
    normalizedName.includes("pharmacy")
  ) {
    return <Pill className="h-4 w-4 shrink-0 text-emerald-600" />;
  }
  if (normalizedCode === "LAB" || normalizedName.includes("laborat")) {
    return <FlaskConical className="h-4 w-4 shrink-0 text-cyan-500" />;
  }

  return <Building2 className="h-4 w-4 shrink-0 text-primary" />;
}

// Tailored Lucide icons for specialized workflow Units (sub-queues)
function getUnitIcon(name: string) {
  const n = (name || "").toLowerCase();

  if (n.includes("invoice") || n.includes("bill") || n.includes("payable")) {
    return <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-500" />;
  }
  if (n.includes("claim") || n.includes("expense") || n.includes("reimburse")) {
    return <Receipt className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
  }
  if (n.includes("purchase") || n.includes("order") || n.includes("requisition")) {
    return <ShoppingCart className="h-3.5 w-3.5 shrink-0 text-blue-500" />;
  }
  if (
    n.includes("contract") ||
    n.includes("agreement") ||
    n.includes("mou") ||
    n.includes("nda")
  ) {
    return <FileSignature className="h-3.5 w-3.5 shrink-0 text-indigo-500" />;
  }
  if (n.includes("audit") || n.includes("compliance") || n.includes("investigat")) {
    return <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-cyan-500" />;
  }
  if (
    n.includes("ward") ||
    n.includes("patient") ||
    n.includes("triage") ||
    n.includes("admission") ||
    n.includes("icu")
  ) {
    return <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-500" />;
  }
  if (
    n.includes("staff") ||
    n.includes("leave") ||
    n.includes("payroll") ||
    n.includes("recruit")
  ) {
    return <Users className="h-3.5 w-3.5 shrink-0 text-pink-500" />;
  }

  return (
    <ListFilter className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70 group-hover:text-primary transition-colors" />
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { name: orgName, short_name: orgShortName } = useOrgBranding();
  const { theme, setTheme } = useTheme();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";

  const workflowCtx = useWorkflow();
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    departments,
    activeDepartmentId,
    setActiveDepartmentId,
    activeQueueId,
    setActiveQueueId,
    documents,
    filters,
    setFilters,
    setCommandPaletteOpen,
    setIntelligenceBriefingOpen,
  } = workflowCtx;

  // Track expanded department spaces
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({
    "dept-fin": true,
    "dept-leg": true,
    "dept-hr": false,
    "dept-ops": false,
  });

  const toggleDept = (deptId: string) => {
    setExpandedDepts((prev) => ({ ...prev, [deptId]: !prev[deptId] }));
  };

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "PT";

  // Compute live counts — use real backend status "pending" (not the old "in_review" alias)
  const pendingApprovalsCount = documents.filter((d) => d.status === "pending").length;
  const allDocsCount = documents.length;

  const isDashboardActive = pathname === "/dashboard";
  const isPendingApprovalsActive =
    pathname === "/documents" && filters.statusFilter === "pending" && filters.assigneeId === "all";
  const isMySubmissionsActive =
    pathname === "/documents" && filters.assigneeId === "me";
  const isDraftsActive =
    pathname === "/documents" && filters.statusFilter === "draft";
  const isNeedsRevisionActive =
    pathname === "/documents" && filters.statusFilter === "awaiting_revision";
  const isAllDocsActive =
    pathname === "/documents" &&
    (filters.statusFilter === "all" || !filters.statusFilter) &&
    (filters.assigneeId === "all" || !filters.assigneeId) &&
    activeDepartmentId === "all" &&
    activeQueueId === "all";

  // Role-based permission helpers
  const isSuperAdmin = user?.role?.slug === "super_admin";
  const isAuditor = user?.role?.slug === "auditor";
  const canAccessAdmin = isSuperAdmin;
  const canAccessAudit = isSuperAdmin || isAuditor;

  const displayName =
    (orgName && orgName !== "PTrail" ? orgName : null) ||
    (activeWorkspace?.name && activeWorkspace.name !== "PTrail" ? activeWorkspace.name : null) ||
    "Organization";
  const workspaceInitial = displayName.charAt(0).toUpperCase();

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-sidebar select-none p-0 overflow-hidden">
      <div className="flex h-full w-full">
        {/* ══════════════════════════════════════════════════════════════════════
            RAIL 1: Slim Icon Dock (Far Left, 52px width, Dual-Rail Navigation Dock)
           ══════════════════════════════════════════════════════════════════════ */}
        <div className="w-[52px] shrink-0 flex flex-col items-center py-2.5 bg-muted/40 dark:bg-[#0d0e12] border-r border-border dark:border-[#202227] justify-between z-20">
          {/* Top Icons */}
          <div className="flex flex-col items-center gap-2 w-full">
            {/* Top Workspace Avatar / Logo */}
            <DropdownMenu>
              <DropdownMenuTrigger className="focus-visible:outline-none">
                <div
                  className="flex h-7.5 w-7.5 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-600 text-xs font-bold text-white shadow-xs cursor-pointer hover:opacity-90 transition-opacity"
                  title={displayName}
                >
                  {workspaceInitial}
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" className="w-60 bg-popover border-border text-popover-foreground shadow-lg">
                <DropdownMenuLabel className="text-[10px] uppercase text-muted-foreground">
                  Organizations & Workspaces
                </DropdownMenuLabel>
                {workspaces.map((ws) => (
                  <DropdownMenuItem
                    key={ws.id}
                    onClick={() => setActiveWorkspace(ws)}
                    className="gap-2 text-xs cursor-pointer"
                  >
                    <div
                      className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-white"
                      style={{ backgroundColor: ws.color || "#7b68ee" }}
                    >
                      {ws.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="truncate">{ws.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="w-6 h-[1px] bg-border/60 my-1" />

            {/* Navigation Dock */}
            <button
              onClick={() => router.push("/dashboard")}
              className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                isDashboardActive
                  ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-semibold"
                  : "text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground"
              }`}
              title="Dashboard Overview"
            >
              <Home className="h-4 w-4" />
              {pendingApprovalsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-pink-500 px-0.5 text-[8.5px] font-bold text-white ring-1 ring-background dark:ring-[#0d0e12]">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => router.push("/documents")}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                pathname === "/documents"
                  ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white"
                  : "text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground"
              }`}
              title="Document Registry"
            >
              <Calendar className="h-4 w-4" />
            </button>

            <button
              onClick={() => router.push("/documents/new/scanned")}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                pathname === "/documents/new/scanned"
                  ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white"
                  : "text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground"
              }`}
              title="Ingest External Scanned Mail"
            >
              <FileUp className="h-4 w-4" />
            </button>

            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-fuchsia-400 transition-colors"
              title="AI Intelligence Briefing & Search (⌘K)"
            >
              <Sparkles className="h-4 w-4" />
            </button>

            {/* Staff Directory — visible to super_admin */}
            {canAccessAdmin && (
              <button
                onClick={() => router.push("/admin/users")}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors"
                title="Staff Directory & Biometric Signatures"
              >
                <Users className="h-4 w-4" />
              </button>
            )}

            {canAccessAdmin && (
              <button
                onClick={() => router.push("/admin/ai-insights")}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  pathname === "/admin/ai-insights"
                    ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white"
                    : "text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground"
                }`}
                title="AI Intelligence & Analytics"
              >
                <Brain className="h-4 w-4" />
              </button>
            )}

            {/* Audit icon — visible to super_admin and auditor */}
            {canAccessAudit && (
              <button
                onClick={() => router.push("/audit-log")}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  pathname === "/audit-log"
                    ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white"
                    : "text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground"
                }`}
                title="Audit Trail & Integrity Verification"
              >
                <ShieldCheck className="h-4 w-4" />
              </button>
            )}

            <button
              onClick={() => router.push("/documents/new")}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors"
              title="New Document Requisition"
            >
              <FileText className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom Dock Utilities */}
          <div className="flex flex-col items-center gap-2 w-full">
            {canAccessAdmin && (
              <button
                onClick={() => router.push("/admin/users")}
                className="flex flex-col items-center text-[9px] text-muted-foreground hover:text-foreground transition-colors p-1"
                title="Staff Directory"
              >
                <UserPlus className="h-3.5 w-3.5 mb-0.5" />
                <span>Staff</span>
              </button>
            )}

            <button
              onClick={toggleSidebar}
              className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors"
              title={isCollapsed ? "Expand Sidebar (⌘B)" : "Collapse Sidebar (⌘B)"}
            >
              <PanelLeftClose className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RAIL 2: Secondary Navigation Sidebar Pane (PTrail Workflow Domains)
           ══════════════════════════════════════════════════════════════════════ */}
        {!isCollapsed && (
          <div className="flex-1 flex flex-col bg-sidebar dark:bg-[#141519] min-w-0 h-full overflow-hidden">
            {/* Header: Brand Title + Prominent "+ New" Button */}
            <div className="flex items-center justify-between px-3.5 py-3 border-b border-border dark:border-[#202227] bg-sidebar dark:bg-[#141519]">
              <h2 className="text-base font-bold tracking-wider text-foreground">PTRAIL</h2>
              <button
                onClick={() => router.push("/documents/new")}
                className="flex items-center gap-1.5 rounded bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-white dark:text-black dark:hover:bg-slate-100 px-2.5 py-1 text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>New</span>
              </button>
            </div>

            {/* Scrollable Navigation Trees */}
            <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3.5 text-sm">
              {/* ─── 1. Document Queues ─────────────────────────────────── */}
              <div className="space-y-1">
                {/* Action Queue — documents pending action */}
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    setFilters((prev) => ({
                      ...prev,
                      statusFilter: "pending",
                      assigneeId: "all",
                      slaStatus: "all",
                    }));
                    router.push("/documents");
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 transition-colors ${
                    isPendingApprovalsActive
                      ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-semibold"
                      : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Inbox className="h-4 w-4 shrink-0 text-pink-500" />
                    <span className="truncate font-medium">Action Queue</span>
                  </div>
                  {pendingApprovalsCount > 0 && (
                    <span className="rounded-full bg-pink-500/20 text-pink-600 dark:text-pink-400 px-2 py-0.5 text-xs font-mono tabular-nums font-bold">
                      {pendingApprovalsCount}
                    </span>
                  )}
                </button>

                {/* My Submissions */}
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    setFilters((prev) => ({
                      ...prev,
                      statusFilter: "all",
                      assigneeId: "me",
                      slaStatus: "all",
                    }));
                    router.push("/documents");
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 transition-colors ${
                    isMySubmissionsActive
                      ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-semibold"
                      : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="h-4 w-4 shrink-0 text-blue-500" />
                    <span className="truncate font-medium">My Submissions</span>
                  </div>
                </button>

                {/* Draft Documents */}
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    setFilters((prev) => ({
                      ...prev,
                      statusFilter: "draft",
                      assigneeId: "all",
                      slaStatus: "all",
                    }));
                    router.push("/documents");
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 transition-colors ${
                    isDraftsActive
                      ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-semibold"
                      : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Clock className="h-4 w-4 shrink-0 text-amber-500" />
                    <span className="truncate font-medium">Draft Documents</span>
                  </div>
                </button>

                {/* Revisions Requested */}
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    setFilters((prev) => ({
                      ...prev,
                      statusFilter: "awaiting_revision",
                      assigneeId: "all",
                      slaStatus: "all",
                    }));
                    router.push("/documents");
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 transition-colors ${
                    isNeedsRevisionActive
                      ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-semibold"
                      : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <RotateCcw className="h-4 w-4 shrink-0 text-rose-500" />
                    <span className="truncate font-medium">Needs Revision</span>
                  </div>
                </button>

                {/* All Documents */}
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    setFilters((prev) => ({
                      ...prev,
                      statusFilter: "all",
                      assigneeId: "all",
                      slaStatus: "all",
                    }));
                    router.push("/documents");
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 transition-colors ${
                    isAllDocsActive
                      ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-semibold"
                      : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Layers className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium">All Documents</span>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground tabular-nums font-semibold">
                    {allDocsCount}
                  </span>
                </button>
              </div>

              {/* ─── 2. Departments & Wards (Institutional Structure) ──────── */}
              <div className="pt-2">
                <div className="flex items-center justify-between px-2.5 py-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  <span>Departments & Units</span>
                  {canAccessAdmin && (
                    <button
                      onClick={() => router.push("/admin/departments")}
                      className="hover:text-foreground transition-colors px-1.5 py-0.5 rounded hover:bg-muted dark:hover:bg-white/5 text-xs font-bold"
                      title="Manage Departments"
                    >
                      +
                    </button>
                  )}
                </div>

                {/* Document Registry Overview */}
                <button
                  onClick={() => {
                    setActiveDepartmentId("all");
                    setActiveQueueId("all");
                    router.push("/documents");
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground transition-colors text-sm font-medium"
                >
                  <div className="flex items-center gap-2 truncate">
                    <Building2 className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">Document Registry — {(orgShortName && orgShortName !== "PTrail" ? orgShortName : null) || (orgName && orgName !== "PTrail" ? orgName : null) || (activeWorkspace?.name && activeWorkspace.name !== "PTrail" ? activeWorkspace.name : null) || "Organization"}</span>
                  </div>
                </button>

                {/* Nested Departments & Workflow Queues */}
                <div className="space-y-0.5 mt-1">
                  {departments.map((dept) => {
                    const isExpanded = !!expandedDepts[dept.id];
                    const isDeptActive = activeDepartmentId === dept.id;
                    const deptDocCount = documents.filter((d) => d.departmentId === dept.id).length;

                    return (
                      <div key={dept.id} className="space-y-0.5">
                        <button
                          onClick={() => toggleDept(dept.id)}
                          className={`group flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left transition-colors text-sm ${
                            isDeptActive && activeQueueId === "all"
                              ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                              : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            {getDepartmentIcon(dept.code, dept.name)}
                            <span className="truncate font-medium">{dept.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-mono tabular-nums text-muted-foreground">
                              {deptDocCount}
                            </span>
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform" />
                            )}
                          </div>
                        </button>

                        {/* Nested Sub-Queues / Units */}
                        {isExpanded && (
                          <div className="ml-3 pl-2.5 border-l border-border dark:border-[#22242a] space-y-0.5">
                            {dept.queues.map((q) => {
                              const isQueueActive =
                                activeDepartmentId === dept.id && activeQueueId === q.id;
                              const queueCount = documents.filter((d) => d.queueId === q.id).length;

                              return (
                                <button
                                  key={q.id}
                                  onClick={() => {
                                    setActiveDepartmentId(dept.id);
                                    setActiveQueueId(q.id);
                                    setFilters((prev) => ({ ...prev, statusFilter: "all" }));
                                    router.push("/documents");
                                  }}
                                  className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs transition-colors ${
                                    isQueueActive
                                      ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                                      : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 truncate">
                                    {getUnitIcon(q.name)}
                                    <span className="truncate">{q.name}</span>
                                  </div>
                                  <span className="text-xs font-mono tabular-nums text-muted-foreground">
                                    {queueCount}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ─── 3. Ingestion & Intake ──────────────────────────── */}
              <div className="pt-2">
                <div className="px-2.5 py-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Intake & Ingestion
                </div>
                <div className="space-y-1">
                  <button
                    onClick={() => router.push("/documents/new/scanned")}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                      pathname === "/documents/new/scanned"
                        ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                        : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                    }`}
                  >
                    <FileUp className="h-4 w-4 shrink-0 text-sky-500" />
                    <span className="font-medium">External Scanned Mail</span>
                  </button>

                  <button
                    onClick={() => router.push("/documents/new")}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground transition-colors"
                  >
                    <FilePlus className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="font-medium">New From Template</span>
                  </button>

                  <button
                    onClick={() => router.push("/integrations")}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                      pathname === "/integrations"
                        ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                        : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                    }`}
                  >
                    <Cloud className="h-4 w-4 shrink-0 text-cyan-500" />
                    <span className="font-medium">Cloud & Email Integrations</span>
                  </button>
                </div>
              </div>

              {/* ─── 4. Workflow Intelligence ──────────────────────── */}
              <div className="pt-2">
                <div className="px-2.5 py-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Workflow Intelligence
                </div>
                <div className="space-y-1">
                  <button
                    onClick={() => setIntelligenceBriefingOpen(true)}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground transition-colors"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                    <span className="font-medium">Daily Intelligence Briefing</span>
                  </button>

                  <button
                    onClick={() => setCommandPaletteOpen(true)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground transition-colors"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Bot className="h-4 w-4 shrink-0 text-indigo-500" />
                      <span className="font-medium truncate">Document Assistant</span>
                    </div>
                    <kbd className="text-xs font-mono px-1.5 py-0.5 rounded bg-muted dark:bg-white/10 text-muted-foreground font-semibold">⌘K</kbd>
                  </button>

                  {canAccessAdmin && (
                    <button
                      onClick={() => router.push("/admin/ai-insights")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/ai-insights"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-sidebar-foreground/85 hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Brain className="h-4 w-4 shrink-0 text-fuchsia-500" />
                      <span className="font-medium">AI Insights & Knowledge</span>
                    </button>
                  )}
                </div>
              </div>

              {/* ─── 5. Institutional Administration ───────────────── */}
              {canAccessAdmin && (
                <div className="pt-2">
                  <div className="px-2.5 py-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Institutional Administration
                  </div>
                  <div className="space-y-1">
                    <button
                      onClick={() => router.push("/admin/workflows")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/workflows"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Workflow className="h-4 w-4 shrink-0 text-indigo-500" />
                      <span className="font-medium">Workflows & Stages</span>
                    </button>
                    <button
                      onClick={() => router.push("/admin/users")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/users"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Users className="h-4 w-4 shrink-0 text-pink-500" />
                      <span className="font-medium">Staff & Biometric Signatures</span>
                    </button>
                    <button
                      onClick={() => router.push("/admin/org-levels")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/org-levels"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Building2 className="h-4 w-4 shrink-0 text-purple-500" />
                      <span className="font-medium">Org Levels & Authority</span>
                    </button>
                    <button
                      onClick={() => router.push("/admin/templates")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/templates"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-blue-500" />
                      <span className="font-medium">Document Templates</span>
                    </button>
                    <button
                      onClick={() => router.push("/admin/stamps")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/stamps"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Stamp className="h-4 w-4 shrink-0 text-amber-500" />
                      <span className="font-medium">Institutional Stamps</span>
                    </button>
                    <button
                      onClick={() => router.push("/admin/acting-assignments")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/acting-assignments"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Briefcase className="h-4 w-4 shrink-0 text-teal-500" />
                      <span className="font-medium">Acting Delegations</span>
                    </button>
                    <button
                      onClick={() => router.push("/admin/settings")}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                        pathname === "/admin/settings"
                          ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                          : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Settings className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="font-medium">Organization Settings</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ─── 6. Audit & Traceability ────────────────────────── */}
              {canAccessAudit && (
                <div className="pt-2">
                  <div className="px-2.5 py-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Audit & Compliance
                  </div>
                  <button
                    onClick={() => router.push("/audit-log")}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                      pathname === "/audit-log"
                        ? "bg-accent text-accent-foreground dark:bg-white/10 dark:text-white font-medium"
                        : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="font-medium">Audit Trail & Tamper Check</span>
                  </button>
                </div>
              )}


            </div>

            {/* Bottom Profile & Theme Strip */}
            <div className="border-t border-border dark:border-[#202227] p-2.5 flex items-center justify-between text-sm bg-sidebar dark:bg-[#141519]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-bold text-white">
                    {initials}
                  </div>
                  <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-background" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">{user?.name || "Marcus"}</div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    if (theme === "dark") setTheme("light");
                    else if (theme === "light") setTheme("system");
                    else setTheme("dark");
                  }}
                  className="rounded p-1.5 text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors"
                  title={`Theme: ${theme || "system"}`}
                >
                  {theme === "dark" ? (
                    <Moon className="h-4 w-4" />
                  ) : theme === "light" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Laptop className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={logout}
                  className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Sidebar>
  );
}
