"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkflow } from "@/components/workflow/workflow-context";
import { Skeleton } from "@/components/ui/skeleton";

export default function QueuePage() {
  const router = useRouter();
  const { setFilters, setActiveDepartmentId, setActiveQueueId } = useWorkflow();

  useEffect(() => {
    setActiveDepartmentId("all");
    setActiveQueueId("all");
    setFilters((prev) => ({
      ...prev,
      statusFilter: "pending",
      assigneeId: "all",
      slaStatus: "all",
    }));
    router.replace("/documents");
  }, [router, setFilters, setActiveDepartmentId, setActiveQueueId]);

  return (
    <div className="flex h-[calc(100vh-80px)] flex-col items-center justify-center p-6 space-y-3">
      <Skeleton className="h-8 w-48 rounded-lg" />
      <Skeleton className="h-4 w-64 rounded-md" />
      <p className="text-xs text-muted-foreground">Redirecting to unified Action Queue…</p>
    </div>
  );
}
