"use client";

import { useEffect, useState, useCallback } from "react";
import { Download, Search } from "lucide-react";
import {
  getAuditLog, getUsers,
  type AuditLogEntry, type AuditLogFilters, type PaginatedResponse,
} from "@/lib/endpoints";
import type { User } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { getToken } from "@/lib/api";
import { AuditShieldIllustration } from "@/components/illustrations";

const ENTITY_TYPES = [
  "document", "user", "role", "department", "org_level",
  "workflow", "template", "stamp", "acting_assignment",
];

export default function AuditLogPage() {
  const [result, setResult] = useState<PaginatedResponse<AuditLogEntry> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<User[]>([]);

  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [eventSearch, setEventSearch] = useState("");

  const fetchLog = useCallback(async (f: AuditLogFilters, p: number) => {
    setLoading(true);
    try {
      setResult(await getAuditLog({ ...f, page: p }));
    } catch {
      toast.error("Failed to load audit log.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLog(filters, page);
  }, [filters, page, fetchLog]);

  useEffect(() => {
    getUsers({ page: 1 }).then((r) => setUsers(r.data)).catch(() => {});
  }, []);

  function handleFilterChange(patch: Partial<AuditLogFilters>) {
    setPage(1);
    setFilters((f) => ({ ...f, ...patch }));
  }

  function handleEventSearch(e: React.FormEvent) {
    e.preventDefault();
    handleFilterChange({ event_type: eventSearch || undefined });
  }

  function buildExportUrl() {
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
    const params = new URLSearchParams();
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    if (filters.event_type) params.set("event_type", filters.event_type);
    if (filters.entity_type) params.set("entity_type", filters.entity_type);
    if (filters.user_id) params.set("user_id", String(filters.user_id));
    const token = getToken();
    if (token) params.set("token", token);
    return `${base}/api/admin/audit-log/export?${params.toString()}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Audit Log</h1>
        <a href={buildExportUrl()} target="_blank" rel="noreferrer">
          <Button variant="outline" size="sm">
            <Download className="mr-1.5 h-4 w-4" /> Export CSV
          </Button>
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {/* Event type search */}
        <form onSubmit={handleEventSearch} className="flex gap-1.5">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-8 w-48"
              placeholder="Event type…"
              value={eventSearch}
              onChange={(e) => setEventSearch(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" size="sm">Search</Button>
        </form>

        {/* Entity type */}
        <Select
          value={filters.entity_type ?? "all"}
          onValueChange={(v) => handleFilterChange({ entity_type: v === "all" ? undefined : v ?? undefined })}
        >
          <SelectTrigger className="w-40"><SelectValue placeholder="All Entities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Entities</SelectItem>
            {ENTITY_TYPES.map((t) => (
              <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* User filter */}
        <Select
          value={filters.user_id ? String(filters.user_id) : "all"}
          onValueChange={(v) => handleFilterChange({ user_id: v === "all" ? undefined : Number(v) })}
        >
          <SelectTrigger className="w-44"><SelectValue placeholder="All Users" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            {users.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
          </SelectContent>
        </Select>

        {/* Date range */}
        <Input
          type="date"
          className="w-36"
          value={filters.from ?? ""}
          onChange={(e) => handleFilterChange({ from: e.target.value || undefined })}
          title="From date"
        />
        <Input
          type="date"
          className="w-36"
          value={filters.to ?? ""}
          onChange={(e) => handleFilterChange({ to: e.target.value || undefined })}
          title="To date"
        />

        {/* Clear */}
        {Object.values(filters).some(Boolean) && (
          <Button
            variant="ghost" size="sm"
            onClick={() => { setFilters({}); setEventSearch(""); setPage(1); }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>User</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Timestamp</TableHead>
              <TableHead>Checksum</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : !result?.data.length ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <AuditShieldIllustration size={130} className="mb-2" />
                    <h4 className="text-sm font-bold text-foreground">Immutable Audit Trail Clean</h4>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                      No matching audit log entries found for the selected entity, user, or date range.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              result.data.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                      {entry.event_type}
                    </code>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {entry.entity_type
                      ? <>{entry.entity_type.replace(/_/g, " ")} <span className="opacity-50">#{entry.entity_id}</span></>
                      : "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {entry.user ? (
                      <div>
                        <div className="font-medium">{entry.user.name}</div>
                        <div className="text-xs text-muted-foreground">{entry.user.email}</div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">System</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs font-mono">
                    {entry.ip_address ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                    {new Date(entry.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {entry.checksum ? (
                      <code className="text-xs text-muted-foreground truncate max-w-[80px] block" title={entry.checksum}>
                        {entry.checksum.slice(0, 8)}…
                      </code>
                    ) : "—"}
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
            Page {result.meta.current_page} of {result.meta.last_page} · {result.meta.total} entries
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page === result.meta.last_page} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
