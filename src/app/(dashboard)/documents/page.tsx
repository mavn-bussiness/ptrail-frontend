"use client";

import React, { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ViewBar } from "@/components/workflow/view-bar";
import { DocumentTableView } from "@/components/workflow/document-table-view";
import { KanbanView } from "@/components/workflow/kanban-view";
import { CalendarView } from "@/components/workflow/calendar-view";
import { TimelineView } from "@/components/workflow/timeline-view";
import { useWorkflow } from "@/components/workflow/workflow-context";

function DocumentsWorkflowContent() {
  const { viewMode, documents, openDocumentDrawer, updateFilter, filters } = useWorkflow();
  const searchParams = useSearchParams();

  useEffect(() => {
    const statusParam = searchParams.get("status");
    if (
      statusParam &&
      ["all", "pending", "draft", "awaiting_revision", "approved"].includes(statusParam) &&
      filters.statusFilter !== statusParam
    ) {
      updateFilter("statusFilter", statusParam as any);
    }

    const docId = searchParams.get("doc") || searchParams.get("open");
    if (docId && documents.length > 0) {
      const parsedId = Number(docId);
      const targetDoc = documents.find((d) => d.id === parsedId);
      if (targetDoc) {
        openDocumentDrawer(targetDoc);
      } else {
        openDocumentDrawer(parsedId);
      }
    }
  }, [searchParams, documents, openDocumentDrawer, updateFilter, filters.statusFilter]);

  return (
    <div className="flex h-full flex-col">
      {/* Workflow View Bar & Filter Controls */}
      <ViewBar />

      {/* Main Multi-Pane View Canvas */}
      <div className="flex-1 flex flex-col min-h-0">
        {viewMode === "list" && <DocumentTableView />}
        {viewMode === "kanban" && <KanbanView />}
        {viewMode === "calendar" && <CalendarView />}
        {viewMode === "timeline" && <TimelineView />}
      </div>
    </div>
  );
}

export default function DocumentsWorkflowPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading workspace…</div>}>
      <DocumentsWorkflowContent />
    </Suspense>
  );
}
