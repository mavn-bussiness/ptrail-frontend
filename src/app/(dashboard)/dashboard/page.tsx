"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { getAiBriefing, getQueueStats } from "@/lib/endpoints";
import type { AiBriefing, QueueStats } from "@/lib/endpoints";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Sparkles, Clock, CheckCircle2, XCircle, AlertTriangle, ArrowRight, FileText, ListChecks } from "lucide-react";

const statConfig = [
  { key: "pending" as const, label: "Pending", icon: Clock, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/30" },
  { key: "overdue" as const, label: "Overdue", icon: AlertTriangle, color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/30" },
  { key: "approved_today" as const, label: "Approved Today", icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/30" },
  { key: "rejected_today" as const, label: "Rejected Today", icon: XCircle, color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-950/30" },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [briefing, setBriefing] = useState<AiBriefing | null>(null);
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [loadingBriefing, setLoadingBriefing] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    getAiBriefing()
      .then(setBriefing)
      .catch(() => {})
      .finally(() => setLoadingBriefing(false));
    getQueueStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, []);

  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Good day, {firstName} 👋</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {user?.role?.name ?? "—"} &middot; {user?.department?.name ?? "No department"}
          </p>
        </div>
        <Link href="/documents/new">
          <Button size="sm" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            New Document
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statConfig.map(({ key, label, icon: Icon, color, bg }) => (
          <Card key={key} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  {loadingStats ? (
                    <Skeleton className="mt-2 h-8 w-12" />
                  ) : (
                    <p className="mt-1 text-3xl font-bold tabular-nums">{stats?.[key] ?? 0}</p>
                  )}
                </div>
                <div className={`rounded-lg p-2 ${bg}`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* AI Briefing */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100 dark:bg-violet-950/50">
                <Sparkles className="h-3.5 w-3.5 text-violet-500" />
              </div>
              AI Daily Briefing
            </CardTitle>
            {briefing && (
              <CardDescription className="text-xs">
                Generated {new Date(briefing.generated_at).toLocaleString()}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {loadingBriefing ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
              </div>
            ) : briefing ? (
              <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {briefing.briefing}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">AI briefing unavailable.</p>
            )}
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { href: "/documents/queue", label: "My Approval Queue", icon: ListChecks },
              { href: "/documents", label: "All Documents", icon: FileText },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-medium hover:bg-muted/60 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  {label}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
