"use client";

import React from "react";
import { X, FileText, Maximize2 } from "lucide-react";
import { useWorkflow } from "./workflow-context";

export function BottomDocumentTray() {
  const { minimizedTabs, restoreMinimizedTab, closeMinimizedTab } = useWorkflow();

  if (minimizedTabs.length === 0) return null;

  return (
    <div className="fixed bottom-3 right-4 z-40 flex items-center gap-2 max-w-xl overflow-x-auto p-1 animate-in fade-in-0 slide-in-from-bottom-2 duration-150">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-popover/90 p-2 shadow-xl backdrop-blur-md">
        <span className="px-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Tray ({minimizedTabs.length})
        </span>

        {minimizedTabs.map((tab) => {
          const statusDotColor =
            tab.status === "approved"
              ? "bg-emerald-500"
              : tab.status === "rejected"
              ? "bg-red-500"
              : tab.status === "in_review" || tab.status === "pending"
              ? "bg-amber-500"
              : "bg-slate-400";

          return (
            <div
              key={tab.id}
              className="group flex items-center gap-2 rounded-lg border border-border/80 bg-background/80 hover:bg-background px-3 py-1.5 text-sm shadow-2xs hover:border-primary/40 hover:shadow-xs transition-all cursor-pointer select-none"
              onClick={() => restoreMinimizedTab(tab.id)}
              title={`Restore ${tab.referenceNo}: ${tab.title}`}
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusDotColor}`} />
              <span className="font-mono text-xs font-bold text-primary">
                {tab.referenceNo}
              </span>
              <span className="hidden sm:inline truncate max-w-32 text-xs text-muted-foreground font-medium">
                {tab.title}
              </span>

              {/* Close Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeMinimizedTab(tab.id);
                }}
                className="ml-1 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title="Dismiss tab"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
