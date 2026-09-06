"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  FileUp,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Workflow,
  Moon,
  Sun,
  Laptop,
  ChevronDown,
  Calendar,
  Sparkles,
  Layers,
} from "lucide-react";
import { useTheme } from "next-themes";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth-context";
import { useWorkflow } from "@/components/workflow/workflow-context";
import { useOrgBranding } from "@/components/layout/org-theme-provider";
import { NotificationBell, NotificationsPanel } from "@/components/layout/notifications-panel";

export function Topbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { name: orgName } = useOrgBranding();
  const {
    setCommandPaletteOpen,
    setIntelligenceBriefingOpen,
    openDocumentDrawer,
    documents,
    isBackendConnected,
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    setActiveDepartmentId,
    setActiveQueueId,
    setFilters,
  } = useWorkflow();

  const isSuperAdmin = user?.role?.slug === "super_admin";
  const [notificationOpen, setNotificationOpen] = useState(false);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "PT";

  const organisationName =
    (orgName && orgName !== "PTrail" ? orgName : null) ||
    (activeWorkspace?.name && activeWorkspace.name !== "PTrail" ? activeWorkspace.name : null) ||
    "Organization";
  const workspaceInitial = organisationName.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-12 w-full shrink-0 items-center justify-between border-b border-border bg-background/95 dark:bg-[#101114]/95 px-3.5 backdrop-blur supports-[backdrop-filter]:bg-background/80 dark:supports-[backdrop-filter]:bg-[#101114]/90 text-foreground">
      {/* ─── Left: Workspace Switcher & Global Context ────────────────────────── */}
      <div className="flex items-center gap-2 min-w-0">
        <SidebarTrigger className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/5 transition-colors" />

        {/* Organization / Workspace Switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-semibold text-foreground hover:bg-muted dark:hover:bg-white/5 transition-colors focus-visible:outline-none">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-600 text-xs font-bold text-white shadow-xs">
              {workspaceInitial}
            </div>
            <span className="truncate max-w-[180px] sm:max-w-[240px] tracking-tight uppercase font-bold text-sm text-foreground/90">
              {organisationName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-68 bg-popover border-border text-popover-foreground shadow-lg">
            <DropdownMenuLabel className="text-xs uppercase tracking-wider font-bold text-muted-foreground">
              Organizations & Workspaces
            </DropdownMenuLabel>
            {workspaces.length > 0 ? (
              workspaces.map((ws) => {
                const wsName = ws.name === "PTrail" ? organisationName : ws.name;
                return (
                  <DropdownMenuItem
                    key={ws.id}
                    onClick={() => setActiveWorkspace(ws)}
                    className={`gap-2.5 text-sm cursor-pointer py-2 ${
                      activeWorkspace?.id === ws.id ? "bg-primary/15 text-primary font-semibold" : ""
                    }`}
                  >
                    <div
                      className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white"
                      style={{ backgroundColor: ws.color || "#7b68ee" }}
                    >
                      {wsName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 truncate">
                      <div className="font-medium">{wsName}</div>
                      <div className="text-xs text-muted-foreground capitalize">{ws.plan || "Enterprise"} portal</div>
                    </div>
                    {activeWorkspace?.id === ws.id && <Check className="h-4 w-4 text-primary" />}
                  </DropdownMenuItem>
                );
              })
            ) : (
              <DropdownMenuItem className="gap-2.5 text-sm py-2">
                <div className="flex h-6 w-6 items-center justify-center rounded bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-600 text-xs font-bold text-white">
                  {workspaceInitial}
                </div>
                <div className="flex-1 truncate">
                  <div className="font-medium">{organisationName}</div>
                  <div className="text-xs text-muted-foreground capitalize">Enterprise portal</div>
                </div>
                <Check className="h-4 w-4 text-primary" />
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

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
          title="Document Registry"
          className="hidden md:flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted dark:hover:bg-white/5 hover:text-foreground transition-colors cursor-pointer"
        >
          <Calendar className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* ─── Center: Document Search & AI Intelligence Briefing Bar ──────────── */}
      <div className="flex items-center gap-2 flex-1 max-w-lg mx-3">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="group relative flex h-8.5 w-full items-center gap-2.5 rounded-md border border-input dark:border-border/80 bg-muted/40 hover:bg-muted/70 dark:bg-[#16171c] dark:hover:bg-[#1a1c22] px-3 text-sm text-muted-foreground shadow-2xs hover:text-foreground transition-all"
        >
          <Search className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          <span className="flex-1 text-left truncate text-xs sm:text-sm">Search documents, references… ⌘K</span>
          <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center rounded border border-border/60 bg-background/50 px-1.5 font-mono text-xs font-medium text-muted-foreground">
            ⌘K
          </kbd>
        </button>

        {/* AI Intelligence Briefing Button */}
        <button
          onClick={() => setIntelligenceBriefingOpen(true)}
          className="hidden sm:flex h-8.5 items-center gap-1.5 rounded-md border border-input dark:border-border/80 bg-muted/40 hover:bg-muted/70 dark:bg-[#16171c] dark:hover:bg-[#1a1c22] px-2.5 text-xs sm:text-sm font-semibold text-foreground hover:border-purple-500/50 transition-all shrink-0"
        >
          <Sparkles className="h-4 w-4 text-fuchsia-400" />
          <span>AI Briefing</span>
        </button>
      </div>


      {/* ─── Right: Backend Indicator, Actions, Notifications & Profile ──────── */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Laravel API Connection Pill */}
        <div
          className="hidden lg:flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 dark:bg-[#16171b] px-2.5 py-1 text-xs font-medium text-muted-foreground"
          title={
            isBackendConnected
              ? "Connected to Laravel API (http://localhost:8000)"
              : "Pre-seeded workflow store (Offline fallback)"
          }
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isBackendConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
            }`}
          />
          <span className="font-mono text-xs font-medium">{isBackendConnected ? "API Online" : "Local"}</span>
        </div>

        {/* Create Split Action */}
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            onClick={() => router.push("/documents/new")}
            className="h-8.5 gap-1.5 px-3.5 text-xs sm:text-sm font-semibold shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Upload Document</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex h-8.5 w-7.5 items-center justify-center rounded-md border border-input bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs uppercase font-bold text-muted-foreground">
                Quick Create
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => router.push("/documents/new")}
                className="gap-2.5 text-sm cursor-pointer py-2"
              >
                <FileUp className="h-4 w-4 text-primary" />
                <div>
                  <div className="font-semibold text-sm">Upload File / PDF</div>
                  <div className="text-xs text-muted-foreground">Invoice, Contract, or PO</div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push("/documents/new/scanned")}
                className="gap-2.5 text-sm cursor-pointer py-2"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <div>
                  <div className="font-semibold text-sm">Register Scanned Document</div>
                  <div className="text-xs text-muted-foreground">Physical mail or memo</div>
                </div>
              </DropdownMenuItem>
              {isSuperAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => router.push("/admin/workflows")}
                    className="gap-2.5 text-sm cursor-pointer py-2"
                  >
                    <Workflow className="h-4 w-4 text-blue-500" />
                    <div>
                      <div className="font-semibold text-sm">New Workflow Queue</div>
                      <div className="text-xs text-muted-foreground">Define approval stages</div>
                    </div>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Separator orientation="vertical" className="h-4 mx-1" />

        {/* Quick Theme Toggle Icon (Sun / Moon / Laptop) */}
        <button
          onClick={() => {
            if (theme === "light") setTheme("dark");
            else if (theme === "dark") setTheme("system");
            else setTheme("light");
          }}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          title={`Active theme: ${theme || "system"}. Click to toggle Light / Dark / System.`}
        >
          {theme === "dark" ? (
            <Moon className="h-4 w-4 text-primary" />
          ) : theme === "light" ? (
            <Sun className="h-4 w-4 text-amber-500" />
          ) : (
            <Laptop className="h-4 w-4 text-blue-400" />
          )}
        </button>

        {/* Notifications Center */}
        <NotificationBell onClick={() => setNotificationOpen(true)} />
        <NotificationsPanel open={notificationOpen} onClose={() => setNotificationOpen(false)} />


        {/* User Profile Menu with ClickUp Online Green Circle */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="relative flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-ring/20 transition-all focus-visible:outline-none cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-slate-700 to-slate-600 text-xs font-semibold text-white shadow-xs border border-border/80">
              {initials}
            </div>
            {/* Green online indicator circle */}
            <span
              className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background"
              title="Online"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="p-2">
              <div className="font-semibold text-xs text-foreground">
                {user?.name || "Authorized Officer"}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {user?.email || "officer@ptrail.org"}
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  {user?.role?.name || "Workflow Member"}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {/* Theme switcher */}
            <DropdownMenuLabel className="text-[10px] uppercase text-muted-foreground">
              Theme Mode
            </DropdownMenuLabel>
            <div className="grid grid-cols-3 gap-1 px-2 py-1">
              <button
                onClick={() => setTheme("light")}
                className={`flex items-center justify-center gap-1 rounded py-1 text-[10px] ${
                  theme === "light" ? "bg-primary/10 text-primary font-bold" : "hover:bg-muted text-muted-foreground"
                }`}
              >
                <Sun className="h-3 w-3" /> Light
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={`flex items-center justify-center gap-1 rounded py-1 text-[10px] ${
                  theme === "dark" ? "bg-primary/10 text-primary font-bold" : "hover:bg-muted text-muted-foreground"
                }`}
              >
                <Moon className="h-3 w-3" /> Dark
              </button>
              <button
                onClick={() => setTheme("system")}
                className={`flex items-center justify-center gap-1 rounded py-1 text-[10px] ${
                  theme === "system" ? "bg-primary/10 text-primary font-bold" : "hover:bg-muted text-muted-foreground"
                }`}
              >
                <Laptop className="h-3 w-3" /> System
              </button>
            </div>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => router.push("/admin/settings")}
              className="gap-2 text-xs cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Preferences</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={logout}
              className="gap-2 text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
            >
              <span>Sign out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
