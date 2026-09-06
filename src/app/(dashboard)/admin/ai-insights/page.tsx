"use client";

import { useEffect, useState } from "react";
import { getWeeklyInsights, askKnowledgeBase, type WeeklyInsights } from "@/lib/endpoints";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AiChat } from "@/components/ui/ai-chat";
import { Sparkles, Brain, CalendarClock, ShieldCheck, TrendingUp, HelpCircle } from "lucide-react";
import { AiBriefingIllustration } from "@/components/illustrations";

export default function AiInsightsPage() {
  const [insights, setInsights] = useState<WeeklyInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWeeklyInsights()
      .then(setInsights)
      .catch(() => setError("Failed to load insights. You may not have permission."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* ═══ Top Executive Header Banner with ClickUp-style Illustration ════ */}
      <div className="relative rounded-2xl border border-border bg-gradient-to-r from-card via-muted/20 to-card p-6 shadow-2xs overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 z-10 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              AI Workflow Intelligence
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
              RAG EMBEDDINGS ACTIVE
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Organisation Intelligence &amp; Knowledge Base
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Weekly workflow synthesis, bottleneck detection, and an AI assistant grounded in your institutional document registry and cryptographic audit logs.
          </p>

          <div className="flex items-center gap-3 pt-2 text-xs text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>SHA-256 Audit Trail Grounding</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span>Weekly Trend Synthesis</span>
            </span>
          </div>
        </div>

        {/* Right Illustration */}
        <div className="shrink-0 flex items-center justify-center p-2">
          <AiBriefingIllustration size={150} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: weekly insights & prompt suggestions */}
        <div className="space-y-5 lg:col-span-2">
          {/* Weekly Workflow Insights */}
          <Card className="shadow-2xs border-border">
            <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                Weekly Workflow Insights
              </CardTitle>
              <CardDescription className="text-xs">
                Synthesized every Monday morning by the AI workflow engine.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : error ? (
                <p className="text-xs text-destructive bg-destructive/10 p-3 rounded-lg border border-destructive/20">
                  {error}
                </p>
              ) : insights?.insights ? (
                <div className="rounded-lg border border-border bg-muted/20 p-3.5 text-xs sm:text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap font-sans">
                  {insights.insights}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
                  <CalendarClock className="h-9 w-9 opacity-30 text-primary" />
                  <p className="text-sm font-semibold text-foreground">
                    {insights?.message ?? "No weekly insights generated yet."}
                  </p>
                  <p className="text-xs max-w-xs">
                    The weekly batch engine executes automatically at the start of each working week.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Suggested Knowledge Base Questions */}
          <Card className="shadow-2xs border-border">
            <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
              <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <HelpCircle className="h-3.5 w-3.5 text-primary" />
                <span>Suggested Questions</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-3">
              {[
                "How many documents are currently pending approval?",
                "Summarise all approved procurement requests this month.",
                "Which department has the most overdue SLA deadlines?",
                "Show me all documents related to budget allocation.",
                "What was the outcome of the last board review meeting?",
              ].map((q) => (
                <div
                  key={q}
                  className="rounded-lg border border-border bg-card hover:bg-muted/40 p-2.5 text-xs text-muted-foreground transition-colors select-none"
                >
                  "{q}"
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right: RAG chat assistant */}
        <div className="lg:col-span-3">
          <div className="sticky top-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Brain className="h-3.5 w-3.5 text-primary" />
                <span>Organisation Knowledge Assistant</span>
              </p>
              <span className="text-[10px] font-mono text-muted-foreground">
                CLICKUP BRAIN ARCHITECTURE
              </span>
            </div>
            <AiChat
              onAsk={(q, h) => askKnowledgeBase(q, h)}
              placeholder="Ask anything about your organisation's documents, workflows, or approvals…"
              className="h-[640px] shadow-2xs border-border"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
