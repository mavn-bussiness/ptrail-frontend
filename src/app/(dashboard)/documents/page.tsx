"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, PlusIcon } from "lucide-react";
import { getDocuments, type DocumentFilters, type PaginatedResponse } from "@/lib/endpoints";
import type { PTrailDocument } from "@/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "awaiting_revision", label: "Awaiting Revision" },
];

export default function DocumentsPage() {
  const [result, setResult] = useState<PaginatedResponse<PTrailDocument> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const fetchDocs = useCallback(async (filters: DocumentFilters) => {
    setLoading(true);
    try {
      const data = await getDocuments(filters);
      setResult(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const filters: DocumentFilters = { page };
    if (search) filters.search = search;
    if (status !== "all") filters.status = status;
    fetchDocs(filters);
  }, [page, status, fetchDocs]); // search applied on submit only

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    const filters: DocumentFilters = { page: 1 };
    if (search) filters.search = search;
    if (status !== "all") filters.status = status;
    fetchDocs(filters);
  }

  function handleStatusChange(value: string | null) {
    setStatus(value ?? "all");
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Documents</h1>
        <Link href="/documents/new">
          <Button size="sm">
            <PlusIcon className="mr-1 h-4 w-4" /> New Document
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search title or reference…"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Current Step</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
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
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  No documents found.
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
                    {new Date(doc.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {result && result.meta.last_page > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {result.meta.current_page} of {result.meta.last_page} &middot;{" "}
            {result.meta.total} total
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
