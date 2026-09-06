"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  FileText,
  Workflow,
  Plus,
  ArrowRight,
  Sparkles,
  ScrollText,
  Clock,
  CheckCircle2,
  X,
  Layers,
} from "lucide-react";
import { useWorkflow } from "./workflow-context";

export function CommandPalette() {
  const router = useRouter();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    documents,
    departments,
    openDocumentDrawer,
    setActiveDepartmentId,
    setActiveQueueId,
    setFilters,
  } = useWorkflow();

  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [commandPaletteOpen]);

  // Filter documents
  const filteredDocs = useMemo(() => {
    if (!query.trim()) return documents.slice(0, 5);
    const q = query.toLowerCase();
    return documents
      .filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.referenceNo.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [documents, query]);

  // Flatten and filter queues
  const filteredQueues = useMemo(() => {
    const allQueues = departments.flatMap((dept) =>
      dept.queues.map((q) => ({ ...q, departmentName: dept.name }))
    );
    if (!query.trim()) return allQueues.slice(0, 3);
    const q = query.toLowerCase();
    return allQueues
      .filter(
        (queue) =>
          queue.name.toLowerCase().includes(q) ||
          queue.departmentName.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [departments, query]);

  if (!commandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-28">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in-0"
        onClick={() => setCommandPaletteOpen(false)}
      />

      {/* Modal Dialog */}
      <div className="relative z-50 w-full max-w-xl overflow-hidden rounded-xl border border-border bg-popover shadow-2xl animate-in fade-in-0 zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center border-b border-border px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground mr-2.5" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a document, workflow, command, or tag…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2.5 space-y-3">
          {/* Quick Actions */}
          {!query.trim() && (
            <div>
              <div className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick Actions
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setCommandPaletteOpen(false);
                    router.push("/documents/new");
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-accent transition-colors text-left"
                >
                  <Plus className="h-4 w-4 text-primary shrink-0" />
                  <span className="flex-1 font-medium">Upload New Document</span>
                  <span className="text-xs text-muted-foreground font-mono">/documents/new</span>
                </button>
                <button
                  onClick={() => {
                    setCommandPaletteOpen(false);
                    setFilters((f) => ({ ...f, priority: "urgent" }));
                    router.push("/documents");
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-accent transition-colors text-left"
                >
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="flex-1 font-medium">Filter by Urgent SLA Thresholds</span>
                </button>
                <button
                  onClick={() => {
                    setCommandPaletteOpen(false);
                    router.push("/audit-log");
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-accent transition-colors text-left"
                >
                  <ScrollText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="flex-1 font-medium">View Integrity Audit Trail</span>
                </button>
              </div>
            </div>
          )}

          {/* Documents Section */}
          {filteredDocs.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Documents
              </div>
              <div className="space-y-1">
                {filteredDocs.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      openDocumentDrawer(doc);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-accent transition-colors text-left"
                  >
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-primary font-bold">
                          {doc.referenceNo}
                        </span>
                        <span className="truncate font-semibold text-foreground">
                          {doc.title}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {doc.departmentName} &middot; {doc.status.replace(/_/g, " ")} &middot; Assignee: {doc.assignee.name}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Workflow Queues Section */}
          {filteredQueues.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Workflow Queues
              </div>
              <div className="space-y-1">
                {filteredQueues.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => {
                      setActiveDepartmentId(q.departmentId);
                      setActiveQueueId(q.id);
                      setCommandPaletteOpen(false);
                      router.push("/documents");
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-accent transition-colors text-left"
                  >
                    <Workflow className="h-4 w-4 text-indigo-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-foreground">{q.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        in {q.departmentName} ({q.documentCount} docs)
                      </span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredDocs.length === 0 && filteredQueues.length === 0 && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No matching documents or workflows found for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-3.5 py-2 text-xs text-muted-foreground">
          <span>Navigate with arrow keys</span>
          <div className="flex items-center gap-2">
            <span>ESC to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
