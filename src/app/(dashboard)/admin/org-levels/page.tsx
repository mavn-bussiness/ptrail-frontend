"use client";

import { useEffect, useState } from "react";
import { PlusIcon, Trash2 } from "lucide-react";
import {
  getOrgLevels, createOrgLevel, updateOrgLevel, deleteOrgLevel,
  type OrgLevelWithCount,
} from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";

interface LevelForm { title: string; rank: string; can_issue_directives: boolean; }
const emptyForm: LevelForm = { title: "", rank: "", can_issue_directives: false };

export default function OrgLevelsPage() {
  const [levels, setLevels] = useState<OrgLevelWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<OrgLevelWithCount | null>(null);
  const [form, setForm] = useState<LevelForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OrgLevelWithCount | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try { setLevels(await getOrgLevels()); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setSheetOpen(true);
  }

  function openEdit(level: OrgLevelWithCount) {
    setEditing(level);
    setForm({
      title: level.title,
      rank: String(level.rank),
      can_issue_directives: level.can_issue_directives ?? false,
    });
    setSheetOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        rank: Number(form.rank),
        can_issue_directives: form.can_issue_directives,
      };
      if (editing) {
        await updateOrgLevel(editing.id, payload);
        toast.success("Org level updated.");
      } else {
        await createOrgLevel(payload);
        toast.success("Org level created.");
      }
      setSheetOpen(false);
      load();
    } catch {
      toast.error("Failed to save. Rank must be unique.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteOrgLevel(deleteTarget.id);
      toast.success("Org level deleted.");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Cannot delete — level is assigned to users.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editing ? "Edit Org Level" : "New Org Level"}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Director, Manager"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Rank</Label>
              <Input
                type="number"
                min={1}
                value={form.rank}
                onChange={(e) => setForm((f) => ({ ...f, rank: e.target.value }))}
                placeholder="1 = highest authority"
              />
              <p className="text-xs text-muted-foreground">Lower number = higher authority. Must be unique.</p>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="can_issue"
                type="checkbox"
                checked={form.can_issue_directives}
                onChange={(e) => setForm((f) => ({ ...f, can_issue_directives: e.target.checked }))}
                className="h-4 w-4 rounded border-input"
              />
              <Label htmlFor="can_issue">Can issue directives</Label>
            </div>
          </div>
          <SheetFooter>
            <Button className="w-full" onClick={handleSave} disabled={saving || !form.title || !form.rank}>
              {saving ? "Saving…" : editing ? "Save Changes" : "Create Level"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Org Level</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <strong>{deleteTarget?.title}</strong>? Levels assigned to users cannot be deleted.
          </p>
          <DialogFooter>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Org Levels</h1>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="mr-1 h-4 w-4" /> New Level
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Can Issue Directives</TableHead>
                <TableHead>Users</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !levels.length ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">No org levels found.</TableCell>
                </TableRow>
              ) : (
                levels.map((level) => (
                  <TableRow key={level.id}>
                    <TableCell>
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-medium">
                        {level.rank}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{level.title}</TableCell>
                    <TableCell>
                      <Badge variant={level.can_issue_directives ? "default" : "secondary"}>
                        {level.can_issue_directives ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell>{level.users_count}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(level)}>Edit</Button>
                        <Button
                          variant="ghost" size="icon"
                          disabled={level.users_count > 0}
                          title={level.users_count > 0 ? "Cannot delete — has users" : "Delete"}
                          onClick={() => setDeleteTarget(level)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
