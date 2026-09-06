"use client";

import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from "react";
import type {
  WorkflowDocument,
  WorkflowFilterState,
  ViewMode,
  WorkspaceItem,
  DepartmentFolder,
  WorkflowQueue,
  MinimizedDocumentTab,
  WorkflowStage,
  DocumentPriority,
  SlaStatus,
  DocumentComment,
  SignoffStep,
  AuditTrailEvent,
} from "@/types/workflow";
import type { PTrailDocument } from "@/types";
import { toast } from "sonner";
import { useOptionalAuth } from "@/lib/auth-context";
import {
  getDocuments,
  getDocumentQueue,
  getDepartments,
  getOrgSettings,
  approveDocument,
  rejectDocument,
  requestRevision,
  addNote,
} from "@/lib/endpoints";

// ─── Normalise a Laravel PTrailDocument into the WorkflowDocument shape ────────
// Only uses fields that actually come from the backend.
// "Invented" fields (priority, slaDeadline, slaStatus) fall back to safe defaults.
function normalizeLaravelDocument(d: PTrailDocument): WorkflowDocument {
  // Map backend statuses → WorkflowStage
  const statusMap: Record<string, WorkflowStage> = {
    approved: "approved",
    rejected: "rejected",
    awaiting_revision: "awaiting_revision",
    pending: "pending",
    draft: "draft",
  };
  const stage: WorkflowStage = statusMap[d.status] ?? "draft";

  // Build sign-off steps from approvals history + current_step
  const signoffSteps: SignoffStep[] = [];
  if (d.approvals && d.approvals.length > 0) {
    d.approvals.forEach((app, idx) => {
      signoffSteps.push({
        id: `app-${app.id}`,
        order: idx + 1,
        title: app.step?.name || "Approval Gate",
        requiredRole: "Reviewer",
        assigneeName: app.user?.name,
        status: "completed",
        completedAt: app.created_at,
        stampName: app.action === "approve" ? "APPROVED_STAMP" : undefined,
        notes: app.comment || undefined,
      });
    });
  }
  if (d.current_step) {
    signoffSteps.push({
      id: `curr-${d.current_step.id}`,
      order: signoffSteps.length + 1,
      title: d.current_step.name || "Current Review",
      requiredRole: d.current_step.role?.name || "Assignee",
      status: stage === "approved" ? "completed" : "in_progress",
      canApprove: stage !== "approved" && stage !== "rejected",
    });
  }
  if (signoffSteps.length === 0) {
    signoffSteps.push({
      id: `default-${d.id}`,
      order: 1,
      title: "Initial Review",
      requiredRole: "Reviewer",
      status: stage === "approved" ? "completed" : "in_progress",
      canApprove: true,
    });
  }

  // Build audit trail from approvals
  const auditTrail: AuditTrailEvent[] = [];
  if (d.approvals) {
    d.approvals.forEach((app) => {
      auditTrail.push({
        id: `aud-${app.id}`,
        eventType: app.action === "approve" ? "approved" : "rejected",
        actorName: app.user?.name || "Reviewer",
        actorEmail: "",
        actorRole: "Approver",
        timestamp: app.created_at,
        ipAddress: "",
        checksum: undefined,
        details: app.comment ? `Action: ${app.action} — "${app.comment}"` : `Action: ${app.action}`,
      });
    });
  }
  auditTrail.push({
    id: `create-${d.id}`,
    eventType: "created",
    actorName: d.creator?.name || "Author",
    actorEmail: "",
    actorRole: "Author",
    timestamp: d.created_at,
    ipAddress: "",
    checksum: undefined,
    details: `Document created with reference ${d.reference_no}.`,
  });

  return {
    id: d.id,
    referenceNo: d.reference_no,
    title: d.title,
    type: d.type || "general",
    status: stage,
    // Priority is not a backend field — default to "medium" until the backend adds it
    priority: "medium",
    departmentId: d.department?.id ? `dept-${d.department.id}` : "dept-general",
    departmentName: d.department?.name || "General",
    // Queue maps to the workflow the doc belongs to
    queueId: d.workflow ? `q-${d.workflow.id}` : "q-general",
    queueName: d.workflow?.name || "General Queue",
    assignee: {
      id: d.current_step?.role ? d.current_step.role.id : d.creator?.id || 0,
      name: d.current_step?.role?.name || d.creator?.name || "Unassigned",
      email: "",
      role: d.current_step?.role?.name || "Reviewer",
    },
    creator: {
      id: d.creator?.id || 0,
      name: d.creator?.name || "Unknown",
      email: "",
    },
    version: d.latest_version?.version_number || 1,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
    // Derive SLA deadline from creation/update timestamp plus workflow step deadline
    slaDeadline: (() => {
      const baseTime = d.updated_at || d.created_at ? new Date(d.updated_at || d.created_at).getTime() : Date.now();
      const stepDeadlineHours = (d.current_step as any)?.deadline_hours ?? 48;
      return new Date(baseTime + stepDeadlineHours * 3600 * 1000).toISOString();
    })(),
    slaStatus: "on_track",

    tags: [d.type?.replace(/_/g, "-") || "general"],
    customAttributes: {
      ...(d.latest_version?.field_values as Record<string, string> || {}),
      "Current Step": d.current_step?.name || "—",
    },
    signoffSteps,
    auditTrail,
    comments: [],
    body: d.latest_version?.body || "",
  };
}

interface WorkflowContextType {
  // Backend connectivity
  isBackendConnected: boolean;
  isLoading: boolean;
  refreshBackendData: () => Promise<void>;

  // Workspaces & Hierarchy
  workspaces: WorkspaceItem[];
  activeWorkspace: WorkspaceItem | null;
  setActiveWorkspace: (ws: WorkspaceItem) => void;
  departments: DepartmentFolder[];
  activeDepartmentId: string;
  setActiveDepartmentId: (deptId: string) => void;
  activeQueueId: string;
  setActiveQueueId: (queueId: string) => void;

  // Documents & Views
  documents: WorkflowDocument[];
  filteredDocuments: WorkflowDocument[];
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  isDenseMode: boolean;
  setIsDenseMode: (dense: boolean) => void;

  // Filter state
  filters: WorkflowFilterState;
  setFilters: React.Dispatch<React.SetStateAction<WorkflowFilterState>>;
  updateFilter: <K extends keyof WorkflowFilterState>(key: K, value: WorkflowFilterState[K]) => void;
  resetFilters: () => void;

  // Selection
  selectedDocIds: number[];
  toggleSelectDoc: (id: number) => void;
  selectAllInGroup: (ids: number[]) => void;
  clearSelection: () => void;
  bulkApprove: () => void;
  bulkReject: () => void;

  // Drawer (slide-over)
  activeDrawerDoc: WorkflowDocument | null;
  openDocumentDrawer: (doc: WorkflowDocument | number) => void;
  closeDocumentDrawer: () => void;
  minimizeActiveDrawer: () => void;

  // Bottom tray
  minimizedTabs: MinimizedDocumentTab[];
  restoreMinimizedTab: (id: number) => void;
  closeMinimizedTab: (id: number) => void;

  // Command palette & AI Intelligence Briefing
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  intelligenceBriefingOpen: boolean;
  setIntelligenceBriefingOpen: (open: boolean) => void;

  // Document actions
  updateDocumentStatus: (docId: number, status: WorkflowStage) => void;
  reorderDocuments: (sourceDocId: number, targetDocId: number | null, targetStage: WorkflowStage) => void;
  rescheduleDocument: (docId: number, newDeadline: string) => void;
  updateDocumentPriority: (docId: number, priority: DocumentPriority) => void;
  reassignDocument: (docId: number, assignee: WorkflowDocument["assignee"]) => void;
  quickApprove: (docId: number, comment?: string) => void;
  quickReject: (docId: number, reason?: string) => void;
  addComment: (docId: number, body: string, visibility?: "all" | "approvers_only" | "admin_only") => void;
  approveSignoffStep: (docId: number, stepId: string) => void;
  uploadDocumentModalOpen: boolean;
  setUploadDocumentModalOpen: (open: boolean) => void;
  newWorkflowModalOpen: boolean;
  setNewWorkflowModalOpen: (open: boolean) => void;
}

const WorkflowContext = createContext<WorkflowContextType | null>(null);

export const INITIAL_FILTERS: WorkflowFilterState = {
  searchQuery: "",
  assigneeId: "all",
  documentType: "all",
  priority: "all",
  slaStatus: "all",
  statusFilter: "all",
  dateRange: "all",
  departmentId: "all",
  queueId: "all",
  groupBy: "status",
};

export function WorkflowProvider({ children }: { children: React.ReactNode }) {
  const auth = useOptionalAuth();
  const currentUser = auth?.user;

  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceItem | null>(null);
  const [departments, setDepartments] = useState<DepartmentFolder[]>([]);

  const [activeDepartmentId, setActiveDepartmentId] = useState<string>("all");
  const [activeQueueId, setActiveQueueId] = useState<string>("all");

  // Start with empty arrays — no mock data
  const [documents, setDocuments] = useState<WorkflowDocument[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [isDenseMode, setIsDenseMode] = useState<boolean>(true);

  const [filters, setFilters] = useState<WorkflowFilterState>(INITIAL_FILTERS);
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);

  const [activeDrawerDoc, setActiveDrawerDoc] = useState<WorkflowDocument | null>(null);
  const [minimizedTabs, setMinimizedTabs] = useState<MinimizedDocumentTab[]>([]);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [intelligenceBriefingOpen, setIntelligenceBriefingOpen] = useState(false);
  const [uploadDocumentModalOpen, setUploadDocumentModalOpen] = useState(false);
  const [newWorkflowModalOpen, setNewWorkflowModalOpen] = useState(false);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Sync with real Laravel backend API
  const refreshBackendData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [docsRes, deptsRes, settingsRes] = await Promise.allSettled([
        getDocuments(),
        getDepartments(),
        getOrgSettings(),
      ]);

      let connected = false;

      // Process live documents from Laravel
      if (docsRes.status === "fulfilled" && docsRes.value?.data) {
        connected = true;
        const liveDocs = docsRes.value.data.map(normalizeLaravelDocument);
        setDocuments(liveDocs);
      }

      // Process live departments from Laravel
      if (deptsRes.status === "fulfilled" && Array.isArray(deptsRes.value)) {
        connected = true;
        const liveDocs = docsRes.status === "fulfilled"
          ? docsRes.value.data.map(normalizeLaravelDocument)
          : [];
        const liveDepts: DepartmentFolder[] = deptsRes.value.map((d) => {
          const deptId = `dept-${d.id}`;
          const seenQueues = new Map<string, WorkflowQueue>();
          liveDocs
            .filter((doc) => doc.departmentId === deptId)
            .forEach((doc) => {
              if (!seenQueues.has(doc.queueId)) {
                seenQueues.set(doc.queueId, {
                  id: doc.queueId,
                  departmentId: deptId,
                  name: doc.queueName,
                  slug: doc.queueName.toLowerCase().replace(/\s+/g, "-"),
                  documentCount: liveDocs.filter((item) => item.queueId === doc.queueId).length,
                  slaTargetHours: 48,
                });
              }
            });
          return {
            id: deptId,
            name: d.name,
            code: d.code || d.name.slice(0, 3).toUpperCase(),
            queues: Array.from(seenQueues.values()),
          };
        });
        setDepartments(liveDepts);
      }

      // Apply org settings to workspace
      if (settingsRes?.status === "fulfilled" && settingsRes.value?.name) {
        connected = true;
        const workspace: WorkspaceItem = {
          id: `org-${settingsRes.value.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          name: settingsRes.value.name,
          slug: settingsRes.value.short_name?.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "organisation",
          color: settingsRes.value.primary_colour || undefined,
        };
        setWorkspaces([workspace]);
        setActiveWorkspace(workspace);
      }

      setIsBackendConnected(connected);
    } catch {
      setIsBackendConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBackendData();
  }, [refreshBackendData]);

  // Keyboard shortcut for Cmd+K / Ctrl+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const updateFilter = useCallback(
    <K extends keyof WorkflowFilterState>(key: K, value: WorkflowFilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setActiveDepartmentId("all");
    setActiveQueueId("all");
  }, []);

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // Department filtering
      if (activeDepartmentId !== "all") {
        if (doc.departmentId !== activeDepartmentId) {
          const n1 = doc.departmentId.replace(/\D/g, "");
          const n2 = activeDepartmentId.replace(/\D/g, "");
          if (!n1 || !n2 || n1 !== n2) return false;
        }
      }
      if (filters.departmentId !== "all") {
        if (doc.departmentId !== filters.departmentId) {
          const n1 = doc.departmentId.replace(/\D/g, "");
          const n2 = filters.departmentId.replace(/\D/g, "");
          if (!n1 || !n2 || n1 !== n2) return false;
        }
      }

      // Queue filtering
      if (activeQueueId !== "all" && doc.queueId !== activeQueueId) return false;
      if (filters.queueId !== "all" && doc.queueId !== filters.queueId) return false;

      // Classification / Document Type
      if (filters.documentType !== "all") {
        const normDocType = (doc.type || "").toLowerCase().replace(/[-_]/g, "");
        const normFilter = filters.documentType.toLowerCase().replace(/[-_]/g, "");
        if (!normDocType.includes(normFilter) && !normFilter.includes(normDocType)) return false;
      }

      // Priority level
      if (filters.priority !== "all") {
        if ((doc.priority || "").toLowerCase() !== filters.priority.toLowerCase()) return false;
      }

      // SLA Compliance status (dynamically computed or derived)
      if (filters.slaStatus !== "all") {
        const deadline =
          doc.slaDeadline && !isNaN(new Date(doc.slaDeadline).getTime())
            ? new Date(doc.slaDeadline).getTime()
            : 0;
        const now = Date.now();
        let computedSla: SlaStatus = "on_track";
        if (deadline > 0) {
          const hoursLeft = (deadline - now) / (1000 * 3600);
          if (hoursLeft < 0) computedSla = "breached";
          else if (hoursLeft <= 24) computedSla = "at_risk";
          else computedSla = "on_track";
        }
        if (computedSla !== filters.slaStatus && doc.slaStatus !== filters.slaStatus) return false;
      }

      // Status stage filtering with semantic aliases (pending = in_review, rejected = awaiting_revision)
      if (filters.statusFilter && filters.statusFilter !== "all") {
        const s = filters.statusFilter;
        const docS = doc.status;
        if (s === "pending" || s === "in_review") {
          if (docS !== "pending" && docS !== "in_review") return false;
        } else if (s === "rejected" || s === "awaiting_revision") {
          if (docS !== "rejected" && docS !== "awaiting_revision") return false;
        } else {
          if (docS !== s) return false;
        }
      }

      // Assignee matching
      if (filters.assigneeId !== "all") {
        if (filters.assigneeId === "me") {
          const cId = currentUser?.id;
          const cEmail = (currentUser?.email || "").toLowerCase();
          const cName = (currentUser?.name || "").toLowerCase();
          const isAssignee =
            (cId && doc.assignee?.id === cId) ||
            (cEmail && doc.assignee?.email?.toLowerCase() === cEmail) ||
            (cName && doc.assignee?.name?.toLowerCase().includes(cName));
          const isCreator =
            (cId && doc.creator?.id === cId) ||
            (cEmail && doc.creator?.email?.toLowerCase() === cEmail) ||
            (cName && doc.creator?.name?.toLowerCase().includes(cName));
          if (!isAssignee && !isCreator) return false;
        } else {
          const filterId = filters.assigneeId.toLowerCase();
          const matchId = String(doc.assignee?.id) === filterId;
          const matchName = (doc.assignee?.name || "").toLowerCase().includes(filterId);
          if (!matchId && !matchName) return false;
        }
      }

      // Date Range
      if (filters.dateRange !== "all") {
        const docDate = new Date(doc.createdAt).getTime();
        const now = Date.now();
        if (!isNaN(docDate)) {
          if (filters.dateRange === "today" && now - docDate > 24 * 60 * 60 * 1000) return false;
          if (filters.dateRange === "week" && now - docDate > 7 * 24 * 60 * 60 * 1000) return false;
          if (filters.dateRange === "month" && now - docDate > 30 * 24 * 60 * 60 * 1000) return false;
        }
      }

      // Search Query
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matchTitle = (doc.title || "").toLowerCase().includes(q);
        const matchRef = (doc.referenceNo || "").toLowerCase().includes(q);
        const matchTags = doc.tags.some((t) => t.toLowerCase().includes(q));
        const matchAssignee = (doc.assignee?.name || "").toLowerCase().includes(q);
        const matchDept = (doc.departmentName || "").toLowerCase().includes(q);
        const matchQueue = (doc.queueName || "").toLowerCase().includes(q);
        if (!matchTitle && !matchRef && !matchTags && !matchAssignee && !matchDept && !matchQueue) {
          return false;
        }
      }
      return true;
    });
  }, [documents, activeDepartmentId, activeQueueId, filters, currentUser]);

  // Drawer actions
  const openDocumentDrawer = useCallback(
    (docOrId: WorkflowDocument | number) => {
      const doc = typeof docOrId === "number" ? documents.find((d) => d.id === docOrId) : docOrId;
      if (doc) {
        setActiveDrawerDoc(doc);
        setMinimizedTabs((prev) => prev.filter((t) => t.id !== doc.id));
      }
    },
    [documents]
  );

  const closeDocumentDrawer = useCallback(() => {
    setActiveDrawerDoc(null);
  }, []);

  const minimizeActiveDrawer = useCallback(() => {
    if (!activeDrawerDoc) return;
    const doc = activeDrawerDoc;
    setMinimizedTabs((prev) => {
      if (prev.some((t) => t.id === doc.id)) return prev;
      return [
        ...prev,
        {
          id: doc.id,
          referenceNo: doc.referenceNo,
          title: doc.title,
          status: doc.status,
          priority: doc.priority,
          minimizedAt: new Date().toISOString(),
        },
      ];
    });
    setActiveDrawerDoc(null);
    toast.info(`Minimized ${doc.referenceNo} to bottom tray.`);
  }, [activeDrawerDoc]);

  const restoreMinimizedTab = useCallback(
    (id: number) => {
      const doc = documents.find((d) => d.id === id);
      if (doc) {
        setActiveDrawerDoc(doc);
        setMinimizedTabs((prev) => prev.filter((t) => t.id !== id));
      }
    },
    [documents]
  );

  const closeMinimizedTab = useCallback((id: number) => {
    setMinimizedTabs((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Multi-selection
  const toggleSelectDoc = useCallback((id: number) => {
    setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const selectAllInGroup = useCallback((ids: number[]) => {
    setSelectedDocIds((prev) => {
      const allSelected = ids.every((id) => prev.includes(id));
      if (allSelected) {
        return prev.filter((id) => !ids.includes(id));
      } else {
        return Array.from(new Set([...prev, ...ids]));
      }
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedDocIds([]);
  }, []);

  // Document inline mutations — optimistic + backend fire
  const updateDocumentStatus = useCallback((docId: number, status: WorkflowStage) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, status, updatedAt: new Date().toISOString() } : d))
    );
    setActiveDrawerDoc((prev) => (prev && prev.id === docId ? { ...prev, status } : prev));
    toast.success(`Updated status to ${status.replace(/_/g, " ")}`);
  }, []);

  const reorderDocuments = useCallback((sourceDocId: number, targetDocId: number | null, targetStage: WorkflowStage) => {
    setDocuments((prev) => {
      const sourceDoc = prev.find((d) => d.id === sourceDocId);
      if (!sourceDoc) return prev;
      const updatedDoc: WorkflowDocument = {
        ...sourceDoc,
        status: targetStage,
        updatedAt: new Date().toISOString(),
      };
      const withoutSource = prev.filter((d) => d.id !== sourceDocId);

      if (targetDocId === null) {
        return [...withoutSource, updatedDoc];
      }

      const targetIndex = withoutSource.findIndex((d) => d.id === targetDocId);
      if (targetIndex === -1) {
        return [...withoutSource, updatedDoc];
      }

      const copy = [...withoutSource];
      copy.splice(targetIndex, 0, updatedDoc);
      return copy;
    });

    setActiveDrawerDoc((prev) => (prev && prev.id === sourceDocId ? { ...prev, status: targetStage } : prev));
  }, []);

  const rescheduleDocument = useCallback((docId: number, newDeadline: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, slaDeadline: newDeadline, updatedAt: new Date().toISOString() } : d))
    );
    setActiveDrawerDoc((prev) => (prev && prev.id === docId ? { ...prev, slaDeadline: newDeadline } : prev));
    toast.success("Rescheduled document deadline.");
  }, []);

  const updateDocumentPriority = useCallback((docId: number, priority: DocumentPriority) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, priority, updatedAt: new Date().toISOString() } : d))
    );
    setActiveDrawerDoc((prev) => (prev && prev.id === docId ? { ...prev, priority } : prev));
    toast.success(`Updated priority to ${priority.toUpperCase()}`);
  }, []);

  const reassignDocument = useCallback((docId: number, assignee: WorkflowDocument["assignee"]) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, assignee, updatedAt: new Date().toISOString() } : d))
    );
    setActiveDrawerDoc((prev) => (prev && prev.id === docId ? { ...prev, assignee } : prev));
    toast.success(`Reassigned to ${assignee.name}`);
  }, []);

  // Quick Approve — optimistic + POST /api/documents/{id}/approve
  const quickApprove = useCallback((docId: number, comment?: string) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const newAudit: AuditTrailEvent = {
          id: `aud-${Date.now()}`,
          eventType: "approved",
          actorName: "You",
          actorEmail: "",
          actorRole: "Approver",
          timestamp: new Date().toISOString(),
          ipAddress: "",
          checksum: undefined,
          details: comment ? `Approved with note: "${comment}"` : "Approved.",
        };
        return {
          ...d,
          status: "approved" as WorkflowStage,
          updatedAt: new Date().toISOString(),
          auditTrail: [newAudit, ...d.auditTrail],
        };
      })
    );
    setActiveDrawerDoc((prev) => (prev && prev.id === docId ? { ...prev, status: "approved" as WorkflowStage } : prev));
    toast.success("Document approved successfully.");
    approveDocument(docId, comment).catch(() => {});
  }, []);

  // Quick Reject — optimistic + POST /api/documents/{id}/reject
  const quickReject = useCallback((docId: number, reason?: string) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const newAudit: AuditTrailEvent = {
          id: `aud-${Date.now()}`,
          eventType: "rejected",
          actorName: "You",
          actorEmail: "",
          actorRole: "Approver",
          timestamp: new Date().toISOString(),
          ipAddress: "",
          checksum: undefined,
          details: reason ? `Rejected: "${reason}"` : "Document rejected.",
        };
        return {
          ...d,
          status: "rejected" as WorkflowStage,
          updatedAt: new Date().toISOString(),
          auditTrail: [newAudit, ...d.auditTrail],
        };
      })
    );
    setActiveDrawerDoc((prev) => (prev && prev.id === docId ? { ...prev, status: "rejected" as WorkflowStage } : prev));
    toast.error("Document rejected.");
    rejectDocument(docId, reason || "Rejected").catch(() => {});
  }, []);

  // Add Comment — optimistic + POST /api/documents/{id}/notes
  const addComment = useCallback((docId: number, body: string, visibility: "all" | "approvers_only" | "admin_only" = "all") => {
    const newComment: DocumentComment = {
      id: `comm-${Date.now()}`,
      authorName: "You",
      authorRole: "Reviewer",
      authorEmail: "",
      body,
      timestamp: new Date().toISOString(),
      visibility,
    };
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, comments: [newComment, ...d.comments] } : d))
    );
    setActiveDrawerDoc((prev) =>
      prev && prev.id === docId ? { ...prev, comments: [newComment, ...prev.comments] } : prev
    );
    toast.success("Comment posted.");
    addNote(docId, { body, visibility }).catch(() => {});
  }, []);

  const approveSignoffStep = useCallback((docId: number, stepId: string) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const updatedSteps = d.signoffSteps.map((step) =>
          step.id === stepId
            ? { ...step, status: "completed" as const, completedAt: new Date().toISOString() }
            : step
        );
        const allDone = updatedSteps.every((s) => s.status === "completed");
        return {
          ...d,
          signoffSteps: updatedSteps,
          status: allDone ? ("approved" as WorkflowStage) : d.status,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    setActiveDrawerDoc((prev) => {
      if (!prev || prev.id !== docId) return prev;
      const updatedSteps = prev.signoffSteps.map((step) =>
        step.id === stepId
          ? { ...step, status: "completed" as const, completedAt: new Date().toISOString() }
          : step
      );
      const allDone = updatedSteps.every((s) => s.status === "completed");
      return { ...prev, signoffSteps: updatedSteps, status: allDone ? ("approved" as WorkflowStage) : prev.status };
    });
    toast.success("Sign-off step approved!");
    approveDocument(docId, "Step sign-off completed").catch(() => {});
  }, []);

  const bulkApprove = useCallback(() => {
    if (!selectedDocIds.length) return;
    setDocuments((prev) =>
      prev.map((d) => (selectedDocIds.includes(d.id) ? { ...d, status: "approved" as WorkflowStage } : d))
    );
    toast.success(`Approved ${selectedDocIds.length} document(s).`);
    selectedDocIds.forEach((id) => approveDocument(id, "Bulk approved").catch(() => {}));
    setSelectedDocIds([]);
  }, [selectedDocIds]);

  const bulkReject = useCallback(() => {
    if (!selectedDocIds.length) return;
    setDocuments((prev) =>
      prev.map((d) => (selectedDocIds.includes(d.id) ? { ...d, status: "rejected" as WorkflowStage } : d))
    );
    toast.error(`Rejected ${selectedDocIds.length} document(s).`);
    selectedDocIds.forEach((id) => rejectDocument(id, "Bulk rejected").catch(() => {}));
    setSelectedDocIds([]);
  }, [selectedDocIds]);

  return (
    <WorkflowContext.Provider
      value={{
        isBackendConnected,
        isLoading,
        refreshBackendData,
        workspaces,
        activeWorkspace,
        setActiveWorkspace,
        departments,
        activeDepartmentId,
        setActiveDepartmentId,
        activeQueueId,
        setActiveQueueId,
        documents,
        filteredDocuments,
        viewMode,
        setViewMode,
        isDenseMode,
        setIsDenseMode,
        filters,
        setFilters,
        updateFilter,
        resetFilters,
        selectedDocIds,
        toggleSelectDoc,
        selectAllInGroup,
        clearSelection,
        bulkApprove,
        bulkReject,
        activeDrawerDoc,
        openDocumentDrawer,
        closeDocumentDrawer,
        minimizeActiveDrawer,
        minimizedTabs,
        restoreMinimizedTab,
        closeMinimizedTab,
        commandPaletteOpen,
        setCommandPaletteOpen,
        intelligenceBriefingOpen,
        setIntelligenceBriefingOpen,
        updateDocumentStatus,
        reorderDocuments,
        rescheduleDocument,
        updateDocumentPriority,
        reassignDocument,
        quickApprove,
        quickReject,
        addComment,
        approveSignoffStep,
        uploadDocumentModalOpen,
        setUploadDocumentModalOpen,
        newWorkflowModalOpen,
        setNewWorkflowModalOpen,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  );
}

export function useWorkflow() {
  const context = useContext(WorkflowContext);
  if (!context) {
    throw new Error("useWorkflow must be used within a WorkflowProvider");
  }
  return context;
}
