"use client";

import { useEffect, useState } from "react";
import { PlusIcon, Trash2, GripVertical, History } from "lucide-react";
import {
  getWorkflows, getWorkflow, createWorkflow, updateWorkflow,
  getRoles, getWorkflowChangeLogs,
  type WorkflowStepPayload, type RoleWithCount, type WorkflowChangeLog,
} from "@/lib/endpoints";
import type { Workflow, WorkflowStep } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const STEP_TYPES = ["approval", "review", "funds_check", "notification", "conditional"];

type StepDraft = Omit<WorkflowStepPayload, "order" | "step_type"> & { _key: string; step_type: (typeof STEP_TYPES)[number] };

function newStep(): StepDraft {
  return {
    _key: crypto.randomUUID(),
    name: "",
    assigned_role_id: 0,
    step_type: "approval",
    is_mandatory: true,
    is_parallel: false,
    deadline_hours: null,
    escalation_role_id: null,
    min_org_level_rank: null,
  };
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<(Workflow & { steps_count: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<RoleWithCount[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Workflow | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [steps, setSteps] = useState<StepDraft[]>([newStep()]);
  const [saving, setSaving] = useState(false);
  const [logsWf, setLogsWf] = useState<(Workflow & { steps_count: number }) | null>(null);
  const [logs, setLogs] = useState<WorkflowChangeLog[]>([]);
  const [logsOpen, setLogsOpen] = useState(false);

  async function openLogs(wf: Workflow & { steps_count: number }) {
    setLogsWf(wf);
    setLogs([]);
    setLogsOpen(true);
    try { setLogs(await getWorkflowChangeLogs(wf.id)); }
    catch { toast.error("Failed to load change logs."); }
  }

  async function load() {
    setLoading(true);
    try { setWorkflows(await getWorkflows()); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    getRoles().then(setRoles);
  }, []);

  async function openCreate() {
    setEditing(null);
    setName(""); setDescription(""); setReason("");
    setSteps([newStep()]);
    setSheetOpen(true);
  }

  async function openEdit(wf: Workflow & { steps_count: number }) {
    try {
      const full = await getWorkflow(wf.id);
      setEditing(full);
      setName(full.name);
      setDescription(full.description ?? "");
      setReason("");
      setSteps(
        (full.steps ?? []).map((s: WorkflowStep) => ({
          _key: String(s.id),
          name: s.name,
          assigned_role_id: s.assigned_role?.id ?? 0,
          step_type: s.step_type,
          is_mandatory: s.is_mandatory,
          is_parallel: s.is_parallel,
          deadline_hours: s.deadline_hours ?? null,
          escalation_role_id: s.escalation_role?.id ?? null,
          min_org_level_rank: s.min_org_level_rank ?? null,
        }))
      );
      setSheetOpen(true);
    } catch {
      toast.error("Failed to load workflow.");
    }
  }

  function updateStep(key: string, patch: Partial<StepDraft>) {
    setSteps((prev) => prev.map((s) => s._key === key ? { ...s, ...patch } : s));
  }

  function removeStep(key: string) {
    setSteps((prev) => prev.filter((s) => s._key !== key));
  }

  async function handleSave() {
    if (steps.some((s) => !s.name || !s.assigned_role_id)) {
      toast.error("All steps need a name and assigned role.");
      return;
    }
    setSaving(true);
    try {
      const stepsPayload: WorkflowStepPayload[] = steps.map((s, i) => ({
        name: s.name,
        order: i + 1,
        assigned_role_id: s.assigned_role_id,
        step_type: s.step_type,
        is_mandatory: s.is_mandatory,
        is_parallel: s.is_parallel,
        deadline_hours: s.deadline_hours,
        escalation_role_id: s.escalation_role_id,
        min_org_level_rank: s.min_org_level_rank,
      }));

      if (editing) {
        if (!reason.trim()) { toast.error("A reason is required when editing a workflow."); setSaving(false); return; }
        await updateWorkflow(editing.id, { name, description: description || undefined, reason, steps: stepsPayload });
        toast.success("Workflow updated.");
      } else {
        await createWorkflow({ name, description: description || undefined, steps: stepsPayload });
        toast.success("Workflow created.");
      }
      setSheetOpen(false);
      load();
    } catch {
      toast.error("Failed to save workflow.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Sheet open={logsOpen} onOpenChange={setLogsOpen}>
        <SheetContent>
          <SheetHeader><SheetTitle>Change Logs — {logsWf?.name}</SheetTitle></SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No change logs yet.</p>
            ) : logs.map(log => (
              <div key={log.id} className="rounded-md border p-3 space-y-1 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{log.changed_by?.name ?? "System"}</span>
                  <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString()}</span>
                </div>
                <p className="text-xs text-muted-foreground italic">"{log.reason}"</p>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{editing ? "Edit Workflow" : "New Workflow"}</SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 space-y-4 py-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Description <span className="text-muted-foreground">(optional)</span></Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            {editing && (
              <div className="space-y-1.5">
                <Label>Reason for change <span className="text-destructive">*</span></Label>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Required — logged in change history" />
              </div>
            )}

            <Separator />

            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Steps</p>
              <Button size="sm" variant="outline" onClick={() => setSteps((s) => [...s, newStep()])}>
                <PlusIcon className="mr-1 h-3 w-3" /> Add Step
              </Button>
            </div>

            <div className="space-y-3">
              {steps.map((step, idx) => (
                <div key={step._key} className="rounded-md border p-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-xs font-medium text-muted-foreground">Step {idx + 1}</span>
                    <Button
                      variant="ghost" size="icon"
                      className="ml-auto h-6 w-6"
                      disabled={steps.length === 1}
                      onClick={() => removeStep(step._key)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Step Name</Label>
                    <Input
                      className="h-7 text-sm"
                      value={step.name}
                      onChange={(e) => updateStep(step._key, { name: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Type</Label>
                      <Select
                        value={step.step_type}
                        onValueChange={(v) => updateStep(step._key, { step_type: v ?? "approval" })}
                      >
                        <SelectTrigger className="h-7 text-xs w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {STEP_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Assigned Role</Label>
                      <Select
                        value={step.assigned_role_id ? String(step.assigned_role_id) : ""}
                        onValueChange={(v) => updateStep(step._key, { assigned_role_id: Number(v) })}
                      >
                        <SelectTrigger className="h-7 text-xs w-full"><SelectValue placeholder="Select…" /></SelectTrigger>
                        <SelectContent>
                          {roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Deadline (hours)</Label>
                      <Input
                        className="h-7 text-sm"
                        type="number" min={1}
                        value={step.deadline_hours ?? ""}
                        onChange={(e) => updateStep(step._key, { deadline_hours: e.target.value ? Number(e.target.value) : null })}
                        placeholder="Optional"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Min Org Rank</Label>
                      <Input
                        className="h-7 text-sm"
                        type="number" min={1}
                        value={step.min_org_level_rank ?? ""}
                        onChange={(e) => updateStep(step._key, { min_org_level_rank: e.target.value ? Number(e.target.value) : null })}
                        placeholder="Optional"
                      />
                    </div>
                  </div>
                  <div className="flex gap-4 text-xs">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={step.is_mandatory} onChange={(e) => updateStep(step._key, { is_mandatory: e.target.checked })} />
                      Mandatory
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={step.is_parallel} onChange={(e) => updateStep(step._key, { is_parallel: e.target.checked })} />
                      Parallel
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <SheetFooter>
            <Button className="w-full" onClick={handleSave} disabled={saving || !name || !steps.length}>
              {saving ? "Saving…" : editing ? "Save Changes" : "Create Workflow"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Workflows</h1>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="mr-1 h-4 w-4" /> New Workflow
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Steps</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !workflows.length ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">No workflows found.</TableCell>
                </TableRow>
              ) : (
                workflows.map((wf) => (
                  <TableRow key={wf.id}>
                    <TableCell className="font-medium">{wf.name}</TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate">{wf.description ?? "—"}</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1.5 py-0.5 rounded">v{wf.version}</code></TableCell>
                    <TableCell>{wf.steps_count}</TableCell>
                    <TableCell>
                      <Badge variant={wf.is_active ? "default" : "secondary"}>
                        {wf.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(wf)}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => openLogs(wf)} title="Change logs"><History className="h-4 w-4" /></Button>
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
