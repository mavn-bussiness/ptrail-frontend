"use client";

import React from "react";
import { Clock, AlertCircle, CheckCircle2, ChevronRight, Calendar, User } from "lucide-react";
import { useWorkflow } from "./workflow-context";

export function TimelineView() {
  const { filteredDocuments, openDocumentDrawer } = useWorkflow();

  // Sort by deadline ascending (safely handling missing/empty deadlines)
  const sortedDocs = [...filteredDocuments].sort((a, b) => {
    const timeA = a.slaDeadline && !isNaN(new Date(a.slaDeadline).getTime()) ? new Date(a.slaDeadline).getTime() : Infinity;
    const timeB = b.slaDeadline && !isNaN(new Date(b.slaDeadline).getTime()) ? new Date(b.slaDeadline).getTime() : Infinity;
    return timeA - timeB;
  });

  return (
    <div className="flex-1 overflow-y-auto p-4 bg-muted/20">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h3 className="text-base font-bold text-foreground">SLA & Deadline Schedule</h3>
            <p className="text-sm text-muted-foreground">
              Real-time countdown tracking across multi-stage review gates.
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> On Track
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> At Risk (&lt;24h)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Breached
            </span>
          </div>
        </div>

        {sortedDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground/40 mb-3" />
            <p className="text-base font-semibold text-muted-foreground">No documents found in schedule</p>
            <p className="text-sm text-muted-foreground/70 mt-1">Documents will appear here once submitted into workflow</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedDocs.map((doc) => {
              const hasDeadline = Boolean(doc.slaDeadline && !isNaN(new Date(doc.slaDeadline).getTime()));
              const diffHours = hasDeadline
                ? Math.round((new Date(doc.slaDeadline).getTime() - Date.now()) / (1000 * 60 * 60))
                : 48;
              const isBreached = hasDeadline && diffHours < 0;
              const isAtRisk = hasDeadline && diffHours >= 0 && diffHours <= 24;

              return (
                <div
                  key={doc.id}
                  onClick={() => openDocumentDrawer(doc)}
                  className="flex cursor-pointer flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all"
                >
                  {/* Left: Info */}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        {doc.referenceNo}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${
                          doc.priority === "urgent"
                            ? "bg-red-500/15 text-red-600"
                            : doc.priority === "high"
                            ? "bg-amber-500/15 text-amber-600"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {doc.priority}
                      </span>
                      <span className="text-xs text-muted-foreground capitalize">
                        &middot; {doc.type.replace(/_/g, " ")}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-foreground truncate">{doc.title}</h4>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" /> {doc.assignee.name}
                      </span>
                      <span>&middot;</span>
                      <span className="font-medium">{doc.queueName}</span>
                    </div>
                  </div>

                  {/* Right: SLA Bar & Countdown */}
                  <div className="flex items-center gap-4 sm:w-80 justify-between">
                    <div className="w-full">
                      <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                        <span className="text-muted-foreground">Deadline:</span>
                        <span className="font-mono font-semibold text-foreground">
                          {hasDeadline ? new Date(doc.slaDeadline).toLocaleDateString() : "Standard Review"}
                        </span>
                      </div>
                      {/* Progress Bar */}
                      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            !hasDeadline
                              ? "w-1/2 bg-blue-500"
                              : isBreached
                              ? "w-full bg-red-500"
                              : isAtRisk
                              ? "w-4/5 bg-amber-500"
                              : "w-2/5 bg-emerald-500"
                          }`}
                        />
                      </div>
                    </div>

                    <div className="shrink-0 text-right min-w-24">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold ${
                          !hasDeadline
                            ? "bg-blue-500/15 text-blue-600"
                            : isBreached
                            ? "bg-red-500/15 text-red-600"
                            : isAtRisk
                            ? "bg-amber-500/15 text-amber-600"
                            : "bg-emerald-500/15 text-emerald-600"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {!hasDeadline ? "NORMAL" : isBreached ? "BREACHED" : `${diffHours}h left`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

