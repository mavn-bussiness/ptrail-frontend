"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { getDocumentQueue, type PaginatedResponse } from "@/lib/endpoints";
import type { PTrailDocument } from "@/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

export default function QueuePage() {
  const [result, setResult] = useState<PaginatedResponse<PTrailDocument> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const fetchQueue = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const data = await getDocumentQueue(p);
      setResult(data);
    } catch {
      toast.error("Failed to load queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQueue(page);
  }, [page, fetchQueue]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">My Queue</h1>
          <p className="text-sm text-muted-foreground">
            Documents pending your action.
          </p>
        </div>
        {result && (
          <span className="text-sm text-muted-foreground">
            {result.meta.total} document{result.meta.total !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Step</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : !result?.data.length ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-16 text-center text-muted-foreground"
                >
                  Your queue is empty — nothing pending your action.
                </TableCell>
              </TableRow>
            ) : (
              result.data.map((doc) => (
                <TableRow key={doc.id} className="cursor-pointer">
                  <TableCell>
                    <Link
                      href={`/documents/${doc.id}`}
                      className="font-mono text-xs text-primary hover:underline"
                    >
                      {doc.reference_no}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-xs truncate font-medium">
                    <Link href={`/documents/${doc.id}`} className="hover:underline">
                      {doc.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground capitalize">
                    {doc.type.replace(/_/g, " ")}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={doc.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {doc.department?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {doc.current_step?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {new Date(doc.updated_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {result && result.meta.last_page > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {result.meta.current_page} of {result.meta.last_page}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === result.meta.last_page}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
