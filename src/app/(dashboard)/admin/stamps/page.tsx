"use client";

import { useEffect, useRef, useState } from "react";
import { PlusIcon, Trash2, Upload } from "lucide-react";
import {
  getStamps, createStamp, updateStamp, deleteStamp,
  getDepartments, type OfficialStamp, type DepartmentWithMeta,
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface StampForm {
  name: string;
  department_id: string | null;
  is_institutional: boolean;
  file: File | null;
}

const emptyForm: StampForm = { name: "", department_id: null, is_institutional: false, file: null };

export default function StampsPage() {
  const [stamps, setStamps] = useState<OfficialStamp[]>([]);
  const [departments, setDepartments] = useState<DepartmentWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<OfficialStamp | null>(null);
  const [form, setForm] = useState<StampForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OfficialStamp | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    try { setStamps(await getStamps()); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    getDepartments().then(setDepartments);
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setSheetOpen(true);
  }

  function openEdit(stamp: OfficialStamp) {
    setEditing(stamp);
    setForm({
      name: stamp.name,
      department_id: stamp.department_id ? String(stamp.department_id) : null,
      is_institutional: stamp.is_institutional,
      file: null,
    });
    setSheetOpen(true);
  }

  async function handleSave() {
    if (!editing && !form.file) {
      toast.error("A PNG image is required.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateStamp(editing.id, {
          name: form.name,
          department_id: form.department_id ? Number(form.department_id) : null,
          is_institutional: form.is_institutional,
        });
        toast.success("Stamp updated.");
      } else {
        const fd = new FormData();
        fd.append("name", form.name);
        fd.append("image", form.file!);
        fd.append("is_institutional", String(form.is_institutional));
        if (form.department_id) fd.append("department_id", form.department_id);
        await createStamp(fd);
        toast.success("Stamp created.");
      }
      setSheetOpen(false);
      load();
    } catch {
      toast.error("Failed to save stamp.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStamp(deleteTarget.id);
      toast.success("Stamp deleted.");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete stamp.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleToggleActive(stamp: OfficialStamp) {
    try {
      await updateStamp(stamp.id, { is_active: !stamp.is_active });
      toast.success(stamp.is_active ? "Stamp deactivated." : "Stamp activated.");
      load();
    } catch {
      toast.error("Failed to update stamp.");
    }
  }

  return (
    <>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editing ? "Edit Stamp" : "New Stamp"}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Department <span className="text-muted-foreground">(optional)</span></Label>
              <Select
                value={form.department_id || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, department_id: v === "none" ? null : v }))}
              >
                <SelectTrigger className="w-full"><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {departments.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="institutional"
                type="checkbox"
                checked={form.is_institutional}
                onChange={(e) => setForm((f) => ({ ...f, is_institutional: e.target.checked }))}
                className="h-4 w-4 rounded border-input"
              />
              <Label htmlFor="institutional">Institutional stamp</Label>
            </div>
            {!editing && (
              <div className="space-y-1.5">
                <Label>Image <span className="text-muted-foreground">(PNG only, max 2MB)</span></Label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png"
                  className="hidden"
                  onChange={(e) => setForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {form.file ? form.file.name : "Choose PNG file"}
                </Button>
              </div>
            )}
          </div>
          <SheetFooter>
            <Button className="w-full" onClick={handleSave} disabled={saving || !form.name}>
              {saving ? "Saving…" : editing ? "Save Changes" : "Create Stamp"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Stamp</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Permanently delete <strong>{deleteTarget?.name}</strong>? This cannot be undone.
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
          <h1 className="text-lg font-semibold">Official Stamps</h1>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="mr-1 h-4 w-4" /> New Stamp
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Institutional</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !stamps.length ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">No stamps found.</TableCell>
                </TableRow>
              ) : (
                stamps.map((stamp) => (
                  <TableRow key={stamp.id}>
                    <TableCell className="font-medium">{stamp.name}</TableCell>
                    <TableCell className="text-muted-foreground">{stamp.department?.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={stamp.is_institutional ? "default" : "secondary"}>
                        {stamp.is_institutional ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={stamp.is_active ? "default" : "secondary"}>
                        {stamp.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(stamp)}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => handleToggleActive(stamp)}>
                          {stamp.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(stamp)}>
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
