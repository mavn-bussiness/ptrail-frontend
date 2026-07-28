"use client";

import { useEffect, useState } from "react";
import { getWeeklyInsights, askKnowledgeBase, type WeeklyInsights } from "@/lib/endpoints";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AiChat } from "@/components/ui/ai-chat";
import { Sparkles, Brain, CalendarClock } from "lucide-react";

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
      <div>
        <h2 className="text-xl font-bold tracking-tight">AI Insights</h2>
        <p className="text-sm text-muted-foreground">
          Weekly workflow analysis and an AI assistant that knows your organisation's documents.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: weekly insights */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100 dark:bg-violet-950/50">
                  <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                </div>
                Weekly Workflow Insights
              </CardTitle>
              <CardDescription className="text-xs">
                Generated every Monday by the AI engine.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : error ? (
                <p className="text-sm text-destructive">{error}</p>
              ) : insights?.insights ? (
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                  {insights.insights}
                </p>
              ) : (
                <div className="flex flex-col items-center gap-2 py-6 text-center text-muted-foreground">
                  <CalendarClock className="h-8 w-8 opacity-30" />
                  <p className="text-sm">{insights?.message ?? "No insights generated yet."}</p>
                  <p className="text-xs">The weekly job runs every Monday morning.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* What you can ask */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 dark:bg-blue-950/50">
                  <Brain className="h-3.5 w-3.5 text-blue-500" />
                </div>
                What can I ask?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                "How many documents are pending approval?",
                "Summarise all approved procurement requests this month.",
                "Which department has the most overdue documents?",
                "Show me all documents related to budget allocation.",
                "What was the outcome of the last board meeting?",
              ].map((q) => (
                <p key={q} className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  "{q}"
                </p>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right: RAG chat */}
        <div className="lg:col-span-3">
          <div className="sticky top-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Organisation Knowledge Base
            </p>
            <AiChat
              onAsk={(q, h) => askKnowledgeBase(q, h)}
              placeholder="Ask anything about your organisation's documents, workflows, or approvals."
              className="h-[600px]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
