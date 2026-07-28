"use client";

import { useEffect, useState, useCallback } from "react";
import { PlusIcon, Trash2 } from "lucide-react";
import {
  getActingAssignments, createActingAssignment, deleteActingAssignment,
  getUsers, getRoles, getOrgLevels,
  type ActingAssignment, type RoleWithCount, type OrgLevelWithCount,
  type PaginatedResponse,
} from "@/lib/endpoints";
import type { User } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface AssignForm {
  user_id: string | null;
  org_level_id: string | null;
  role_id: string | null;
  starts_at: string;
  ends_at: string;
  reason: string;
}

const emptyForm: AssignForm = {
  user_id: "", org_level_id: "", role_id: "", starts_at: "", ends_at: "", reason: "",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

function isActive(a: ActingAssignment) {
  const now = Date.now();
  return new Date(a.starts_at).getTime() <= now && new Date(a.ends_at).getTime() >= now;
}

export default function ActingAssignmentsPage() {
  const [result, setResult] = useState<PaginatedResponse<ActingAssignment> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<RoleWithCount[]>([]);
  const [orgLevels, setOrgLevels] = useState<OrgLevelWithCount[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<AssignForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ActingAssignment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAssignments = useCallback(async (p: number) => {
    setLoading(true);
    try { setResult(await getActingAssignments(p)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAssignments(page); }, [page, fetchAssignments]);

  useEffect(() => {
    Promise.all([
      getUsers({ page: 1 }),
      getRoles(),
      getOrgLevels(),
    ]).then(([u, r, o]) => {
      setUsers(u.data);
      setRoles(r);
      setOrgLevels(o);
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await createActingAssignment({
        user_id: Number(form.user_id),
        org_level_id: Number(form.org_level_id),
        role_id: form.role_id ? Number(form.role_id) : null,
        starts_at: form.starts_at,
        ends_at: form.ends_at,
        reason: form.reason || undefined,
      });
      toast.success("Acting assignment created.");
      setSheetOpen(false);
      fetchAssignments(page);
    } catch {
      toast.error("Failed to create assignment.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteActingAssignment(deleteTarget.id);
      toast.success("Assignment removed.");
      setDeleteTarget(null);
      fetchAssignments(page);
    } catch {
      toast.error("Failed to remove assignment.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>New Acting Assignment</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>User</Label>
              <Select value={form.user_id} onValueChange={(v) => setForm((f) => ({ ...f, user_id: v }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select user…" /></SelectTrigger>
                <SelectContent>
                  {users.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Acting Org Level</Label>
              <Select value={form.org_level_id} onValueChange={(v) => setForm((f) => ({ ...f, org_level_id: v }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select level…" /></SelectTrigger>
                <SelectContent>
                  {orgLevels.map((o) => <SelectItem key={o.id} value={String(o.id)}>{o.title} (Rank {o.rank})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Acting Role <span className="text-muted-foreground">(optional)</span></Label>
              <Select
                value={form.role_id || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, role_id: v === "none" ? "" : v }))}
              >
                <SelectTrigger className="w-full"><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Starts At</Label>
                <Input
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ends At</Label>
                <Input
                  type="datetime-local"
                  value={form.ends_at}
                  onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="e.g. Annual leave cover"
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              className="w-full"
              onClick={handleSave}
              disabled={saving || !form.user_id || !form.org_level_id || !form.starts_at || !form.ends_at}
            >
              {saving ? "Saving…" : "Create Assignment"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Remove Assignment</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Remove acting assignment for <strong>{deleteTarget?.user.name}</strong>?
          </p>
          <DialogFooter>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Acting Assignments</h1>
          <Button size="sm" onClick={() => { setForm(emptyForm); setSheetOpen(true); }}>
            <PlusIcon className="mr-1 h-4 w-4" /> New Assignment
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Acting Level</TableHead>
                <TableHead>Acting Role</TableHead>
                <TableHead>Starts</TableHead>
                <TableHead>Ends</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !result?.data.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">No acting assignments found.</TableCell>
                </TableRow>
              ) : (
                result.data.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.user.name}</TableCell>
                    <TableCell>{a.org_level?.title ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{a.role?.name ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">{formatDate(a.starts_at)}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">{formatDate(a.ends_at)}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        isActive(a)
                          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                          : new Date(a.ends_at) < new Date()
                          ? "bg-muted text-muted-foreground"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                      }`}>
                        {isActive(a) ? "Active" : new Date(a.ends_at) < new Date() ? "Expired" : "Upcoming"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(a)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {result && result.meta.last_page > 1 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Page {result.meta.current_page} of {result.meta.last_page}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page === result.meta.last_page} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
