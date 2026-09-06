export type DocumentPriority = "urgent" | "high" | "medium" | "low";

export type WorkflowStage =
  | "draft"
  | "pending"
  | "in_review"     // UI alias for pending
  | "approved"
  | "rejected"
  | "awaiting_revision";




export type SlaStatus = "on_track" | "at_risk" | "breached";

export type ViewMode = "list" | "kanban" | "calendar" | "timeline";

export interface WorkspaceItem {
  id: string;
  name: string;
  slug: string;
  plan?: "Enterprise" | "Business" | "Starter";
  icon?: string;
  avatarBg?: string;
  color?: string;
}

export interface WorkflowQueue {
  id: string;
  departmentId: string;
  name: string;
  slug: string;
  iconName?: string;
  description?: string;
  documentCount: number;
  slaTargetHours: number;
}

export interface DepartmentFolder {
  id: string;
  name: string;
  code: string;
  iconName?: string;
  queues: WorkflowQueue[];
  totalDocuments?: number;
}

export interface SignoffStep {
  id: string;
  order: number;
  title: string;
  requiredRole: string;
  assigneeName?: string;
  assigneeEmail?: string;
  status: "completed" | "in_progress" | "pending";
  completedAt?: string;
  stampName?: string;
  signatureHash?: string;
  notes?: string;
  canApprove?: boolean;
}

export interface AuditTrailEvent {
  id: string;
  eventType:
    | "created"
    | "viewed"
    | "approved"
    | "rejected"
    | "revision_requested"
    | "stamp_applied"
    | "signature_captured"
    | "pdf_archived"
    | "priority_changed"
    | "reassigned";
  actorName: string;
  actorEmail: string;
  actorRole: string;
  avatarUrl?: string;
  timestamp: string;
  ipAddress: string;
  checksum?: string;
  details: string;
}

export interface CommentReply {
  id: string;
  authorName: string;
  authorRole: string;
  authorEmail: string;
  avatarUrl?: string;
  body: string;
  timestamp: string;
}

export interface DocumentComment {
  id: string;
  authorName: string;
  authorRole: string;
  authorEmail: string;
  avatarUrl?: string;
  body: string;
  timestamp: string;
  visibility: "all" | "approvers_only" | "admin_only";
  isPinned?: boolean;
  mentions?: string[];
  replies?: CommentReply[];
}

export interface WorkflowDocument {
  id: number;
  referenceNo: string;
  title: string;
  type: string; // "invoice" | "contract" | "compliance_approval" | "nda" | "purchase_order"
  status: WorkflowStage;
  priority: DocumentPriority;
  departmentId: string;
  departmentName: string;
  queueId: string;
  queueName: string;
  assignee: {
    id: number;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
  };
  creator: {
    id: number;
    name: string;
    email: string;
  };
  version: number;
  createdAt: string;
  updatedAt: string;
  slaDeadline: string; // ISO date
  slaStatus: SlaStatus;
  tags: string[];
  customAttributes: Record<string, string | number | boolean>;
  signoffSteps: SignoffStep[];
  auditTrail: AuditTrailEvent[];
  comments: DocumentComment[];
  previewUrl?: string;
  body?: string;
  fileSizeKb?: number;
}

export interface WorkflowFilterState {
  searchQuery: string;
  assigneeId: string; // "all" | "me" | specific id
  documentType: string; // "all" | specific type
  priority: string; // "all" | DocumentPriority
  slaStatus: string; // "all" | SlaStatus
  statusFilter?: "all" | WorkflowStage;
  dateRange: "all" | "today" | "week" | "month";
  departmentId: string; // "all" | department id
  queueId: string; // "all" | queue id
  groupBy: "status" | "priority" | "department";
}

export interface MinimizedDocumentTab {
  id: number;
  referenceNo: string;
  title: string;
  status: WorkflowStage;
  priority: DocumentPriority;
  minimizedAt: string;
  hasUnsavedChanges?: boolean;
}
