"use client";

import { AuthProvider, useAuth } from "@/lib/auth-context";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { OrgThemeProvider } from "@/components/layout/org-theme-provider";
import { WorkflowProvider } from "@/components/workflow/workflow-context";
import { CommandPalette } from "@/components/workflow/command-palette";
import { BottomDocumentTray } from "@/components/workflow/bottom-document-tray";
import { DocumentDetailDrawer } from "@/components/workflow/document-detail-drawer";
import { DailyIntelligenceBriefingModal } from "@/components/workflow/daily-intelligence-briefing-modal";

function Shell({ children }: { children: React.ReactNode }) {
  const { loading, user } = useAuth();

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <SidebarProvider>
      <OrgThemeProvider>
        <WorkflowProvider>
          <AppSidebar />
          <SidebarInset className="flex flex-col min-h-screen bg-background">
            <Topbar />
            <main className="flex-1 overflow-x-hidden">{children}</main>
          </SidebarInset>
          {/* Global Multi-Tasking Overlays */}
          <DocumentDetailDrawer />
          <BottomDocumentTray />
          <CommandPalette />
          <DailyIntelligenceBriefingModal />
        </WorkflowProvider>
      </OrgThemeProvider>
    </SidebarProvider>
  );
}

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <Shell>{children}</Shell>
    </AuthProvider>
  );
}
