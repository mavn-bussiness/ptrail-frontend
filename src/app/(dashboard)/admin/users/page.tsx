"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { PlusIcon, KeyRound, ShieldOff, ShieldCheck, PenLine } from "lucide-react";
import {
  getUsers, createUser, updateUser, deactivateUser, reactivateUser,
  resetUserPassword, getRoles, getDepartments, getOrgLevels,
  getUserSignatures, captureSignature, revokeSignature,
  type UserFilters, type RoleWithCount, type DepartmentWithMeta, type OrgLevelWithCount, type UserSignature,
} from "@/lib/endpoints";
import type { User } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import type { PaginatedResponse } from "@/lib/endpoints";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserForm {
  name: string;
  email: string;
  department_id: string | null;
  role_id: string | null;
  additional_role_ids: number[];
  org_level_id: string | null;
}

const emptyForm: UserForm = { name: "", email: "", department_id: null, role_id: null, additional_role_ids: [], org_level_id: null };

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const [result, setResult] = useState<PaginatedResponse<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<UserFilters>({});

  // Reference data
  const [roles, setRoles] = useState<RoleWithCount[]>([]);
  const [departments, setDepartments] = useState<DepartmentWithMeta[]>([]);
  const [orgLevels, setOrgLevels] = useState<OrgLevelWithCount[]>([]);

  // Sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Password dialog
  const [pwdUser, setPwdUser] = useState<User | null>(null);
  const [tempPwd, setTempPwd] = useState<string | null>(null);

  // Signatures dialog
  const [sigUser, setSigUser] = useState<User | null>(null);
  const [signatures, setSignatures] = useState<UserSignature[]>([]);
  const [sigOpen, setSigOpen] = useState(false);
  const [sigCapturing, setSigCapturing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);

  async function openSignatures(user: User) {
    setSigUser(user);
    setSigOpen(true);
    setSigCapturing(false);
    try { setSignatures(await getUserSignatures(user.id)); }
    catch { toast.error("Failed to load signatures."); }
  }

  function startDraw(e: React.MouseEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    setDrawing(true);
    ctx.beginPath();
    const r = canvasRef.current!.getBoundingClientRect();
    ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const r = canvasRef.current!.getBoundingClientRect();
    ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
    ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.stroke();
  }

  async function saveSignature() {
    if (!sigUser || !canvasRef.current) return;
    const dataUri = canvasRef.current.toDataURL("image/png");
    try {
      await captureSignature(sigUser.id, dataUri);
      toast.success("Signature captured.");
      setSignatures(await getUserSignatures(sigUser.id));
      setSigCapturing(false);
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    } catch { toast.error("Failed to save signature."); }
  }

  async function handleRevoke(sigId: number, reason: string) {
    if (!sigUser) return;
    try {
      await revokeSignature(sigUser.id, sigId, reason);
      setSignatures(await getUserSignatures(sigUser.id));
      toast.success("Signature revoked.");
    } catch { toast.error("Failed to revoke."); }
  }

  const fetchUsers = useCallback(async (f: UserFilters, p: number) => {
    setLoading(true);
    try {
      setResult(await getUsers({ ...f, page: p }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers(filters, page);
  }, [filters, page, fetchUsers]);

  useEffect(() => {
    Promise.all([getRoles(), getDepartments(), getOrgLevels()]).then(([r, d, o]) => {
      setRoles(r); setDepartments(d); setOrgLevels(o);
    });
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setSheetOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    const secondaryRoles = user.roles?.filter((r) => !r.is_primary).map((r) => r.id) ?? [];
    setForm({
      name: user.name,
      email: user.email,
      department_id: user.department?.id ? String(user.department.id) : null,
      role_id: user.role?.id ? String(user.role.id) : null,
      additional_role_ids: secondaryRoles,
      org_level_id: user.org_level?.id ? String(user.org_level.id) : null,
    });
    setSheetOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        department_id: Number(form.department_id),
        role_id: Number(form.role_id),
        additional_role_ids: form.additional_role_ids,
        org_level_id: Number(form.org_level_id),
      };
      if (editing) {
        await updateUser(editing.id, payload);
        toast.success("User updated.");
      } else {
        const res = await createUser(payload);
        toast.success(`User created. Temporary password: ${res.temporary_password}`, { duration: 10000 });
      }
      setSheetOpen(false);
      fetchUsers(filters, page);
    } catch {
      toast.error("Failed to save user.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(user: User) {
    try {
      if (user.is_active) {
        await deactivateUser(user.id);
        toast.success("User deactivated.");
      } else {
        await reactivateUser(user.id);
        toast.success("User reactivated.");
      }
      fetchUsers(filters, page);
    } catch {
      toast.error("Action failed.");
    }
  }

  async function handleResetPassword(user: User) {
    try {
      const res = await resetUserPassword(user.id);
      setPwdUser(user);
      setTempPwd(res.temporary_password);
    } catch {
      toast.error("Failed to reset password.");
    }
  }

  return (
    <>
      {/* Create / Edit Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editing ? "Edit User" : "New User"}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 space-y-4 py-4">
            {(["name", "email"] as const).map((field) => (
              <div key={field} className="space-y-1.5">
                <Label className="capitalize">{field}</Label>
                <Input
                  value={form[field]}
                  onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={form.department_id} onValueChange={(v) => setForm((f) => ({ ...f, department_id: v }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Primary Role</Label>
              <p className="text-[11px] text-muted-foreground">Primary professional title within the hospital.</p>
              <Select value={form.role_id} onValueChange={(v) => setForm((f) => ({ ...f, role_id: v }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select primary role…" /></SelectTrigger>
                <SelectContent>
                  {roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Additional Roles (Committees & Delegations)</Label>
              <p className="text-[11px] text-muted-foreground">Select any committees or concurrent roles (e.g. Contracts Committee).</p>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border rounded-md bg-muted/20">
                {roles
                  .filter((r) => String(r.id) !== form.role_id)
                  .map((r) => {
                    const isSelected = form.additional_role_ids.includes(r.id);
                    return (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            additional_role_ids: isSelected
                              ? f.additional_role_ids.filter((id) => id !== r.id)
                              : [...f.additional_role_ids, r.id],
                          }));
                        }}
                        className={`text-xs px-2.5 py-1 rounded-md border transition-all ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary font-medium shadow-sm"
                            : "bg-background text-muted-foreground hover:text-foreground hover:bg-muted border-border"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {r.name}
                      </button>
                    );
                  })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Org Level</Label>
              <Select value={form.org_level_id} onValueChange={(v) => setForm((f) => ({ ...f, org_level_id: v }))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {orgLevels.map((o) => <SelectItem key={o.id} value={String(o.id)}>{o.title} (Rank {o.rank})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <SheetFooter>
            <Button
              className="w-full"
              onClick={handleSave}
              disabled={saving || !form.name || !form.email || !form.department_id || !form.role_id || !form.org_level_id}
            >
              {saving ? "Saving…" : editing ? "Save Changes" : "Create User"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Signatures Dialog */}
      <Dialog open={sigOpen} onOpenChange={setSigOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Signatures — {sigUser?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {signatures.length === 0 && !sigCapturing && (
              <p className="text-sm text-muted-foreground">No signatures on file.</p>
            )}
            {signatures.map(sig => (
              <div key={sig.id} className="flex items-center justify-between rounded border p-2 text-xs">
                <div>
                  <span className={sig.is_active ? "text-green-600 font-medium" : "text-muted-foreground line-through"}>
                    {sig.is_active ? "Active" : "Revoked"}
                  </span>
                  <span className="ml-2 text-muted-foreground">{new Date(sig.created_at).toLocaleDateString()}</span>
                </div>
                {sig.is_active && (
                  <button
                    className="text-destructive hover:underline"
                    onClick={() => { const r = prompt("Reason for revocation:"); if (r) handleRevoke(sig.id, r); }}
                  >Revoke</button>
                )}
              </div>
            ))}
            {sigCapturing ? (
              <div className="space-y-2">
                <canvas
                  ref={canvasRef} width={360} height={120}
                  className="w-full rounded border bg-white cursor-crosshair"
                  onMouseDown={startDraw} onMouseMove={draw}
                  onMouseUp={() => setDrawing(false)} onMouseLeave={() => setDrawing(false)}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={saveSignature}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => { setSigCapturing(false); const ctx = canvasRef.current?.getContext("2d"); ctx?.clearRect(0,0,360,120); }}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setSigCapturing(true)}>Capture New Signature</Button>
            )}
          </div>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* Temp Password Dialog */}
      <Dialog open={!!tempPwd} onOpenChange={() => { setTempPwd(null); setPwdUser(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Password Reset</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Temporary password for <strong>{pwdUser?.name}</strong>:
          </p>
          <code className="block rounded bg-muted px-3 py-2 text-sm font-mono">{tempPwd}</code>
          <p className="text-xs text-muted-foreground">Share this securely. It won't be shown again.</p>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* Page */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Users</h1>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="mr-1 h-4 w-4" /> New User
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <Select
            value={filters.role_id ? String(filters.role_id) : "all"}
            onValueChange={(v) => { setPage(1); setFilters((f) => ({ ...f, role_id: v === "all" ? undefined : Number(v) })); }}
          >
            <SelectTrigger className="w-40"><SelectValue placeholder="All Roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              {roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select
            value={filters.department_id ? String(filters.department_id) : "all"}
            onValueChange={(v) => { setPage(1); setFilters((f) => ({ ...f, department_id: v === "all" ? undefined : Number(v) })); }}
          >
            <SelectTrigger className="w-44"><SelectValue placeholder="All Departments" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select
            value={filters.is_active === undefined ? "all" : String(filters.is_active)}
            onValueChange={(v) => { setPage(1); setFilters((f) => ({ ...f, is_active: v === "all" ? undefined : v === "true" })); }}
          >
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Org Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !result?.data.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">No users found.</TableCell>
                </TableRow>
              ) : (
                result.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-muted-foreground">{user.email}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-xs">{user.role?.name ?? "—"}</span>
                        {user.roles && user.roles.filter((r) => !r.is_primary).length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {user.roles
                              .filter((r) => !r.is_primary)
                              .map((r) => (
                                <Badge key={r.id} variant="outline" className="text-[10px] px-1.5 py-0 bg-muted/30">
                                  {r.name}
                                </Badge>
                              ))}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{user.department?.name ?? "—"}</TableCell>
                    <TableCell>{user.org_level?.title ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={user.is_active ? "default" : "secondary"}>
                        {user.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(user)}>Edit</Button>
                        <Button variant="ghost" size="icon" title="Signatures" onClick={() => openSignatures(user)}>
                          <PenLine className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Reset password" onClick={() => handleResetPassword(user)}>
                          <KeyRound className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title={user.is_active ? "Deactivate" : "Reactivate"} onClick={() => handleToggleActive(user)}>
                          {user.is_active ? <ShieldOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {result && result.meta.last_page > 1 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Page {result.meta.current_page} of {result.meta.last_page} · {result.meta.total} total</span>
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
