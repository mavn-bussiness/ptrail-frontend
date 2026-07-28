"use client";

import { useEffect, useState } from "react";
import { PlusIcon, Trash2 } from "lucide-react";
import {
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  type DepartmentWithMeta,
} from "@/lib/endpoints";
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

interface DeptForm { name: string; code: string; parent_id: string | null; }
const emptyForm: DeptForm = { name: "", code: "", parent_id: null };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentWithMeta | null>(null);
  const [form, setForm] = useState<DeptForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DepartmentWithMeta | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try { setDepartments(await getDepartments()); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setSheetOpen(true);
  }

  function openEdit(dept: DepartmentWithMeta) {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code ?? "",
      parent_id: dept.parent_id ? String(dept.parent_id) : null,
    });
    setSheetOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        code: form.code || undefined,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
      };
      if (editing) {
        await updateDepartment(editing.id, payload);
        toast.success("Department updated.");
      } else {
        await createDepartment(payload);
        toast.success("Department created.");
      }
      setSheetOpen(false);
      load();
    } catch {
      toast.error("Failed to save department.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDepartment(deleteTarget.id);
      toast.success("Department deleted.");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Cannot delete — department has users or sub-departments.");
    } finally {
      setDeleting(false);
    }
  }

  // Exclude self from parent options when editing
  const parentOptions = departments.filter((d) => !editing || d.id !== editing.id);

  return (
    <>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editing ? "Edit Department" : "New Department"}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Code <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="font-mono uppercase"
                placeholder="e.g. HR, FIN"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Parent Department <span className="text-muted-foreground">(optional)</span></Label>
              <Select
                value={form.parent_id || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, parent_id: v === "none" ? null : v }))}
              >
                <SelectTrigger className="w-full"><SelectValue placeholder="None (top-level)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (top-level)</SelectItem>
                  {parentOptions.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <SheetFooter>
            <Button className="w-full" onClick={handleSave} disabled={saving || !form.name}>
              {saving ? "Saving…" : editing ? "Save Changes" : "Create Department"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Department</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <strong>{deleteTarget?.name}</strong>? Departments with users or sub-departments cannot be deleted.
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
          <h1 className="text-lg font-semibold">Departments</h1>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="mr-1 h-4 w-4" /> New Department
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Parent</TableHead>
                <TableHead>Users</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !departments.length ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">No departments found.</TableCell>
                </TableRow>
              ) : (
                departments.map((dept) => (
                  <TableRow key={dept.id}>
                    <TableCell className="font-medium">{dept.name}</TableCell>
                    <TableCell>
                      {dept.code
                        ? <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{dept.code}</code>
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{dept.parent?.name ?? "—"}</TableCell>
                    <TableCell>{dept.users_count}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(dept)}>Edit</Button>
                        <Button
                          variant="ghost" size="icon"
                          disabled={dept.users_count > 0}
                          title={dept.users_count > 0 ? "Cannot delete — has users" : "Delete"}
                          onClick={() => setDeleteTarget(dept)}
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
