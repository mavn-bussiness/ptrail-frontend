import { api, publicApi, getToken } from "./api";
import type {
  LoginResponse,
  OnboardingStatus,
  OrgLevel,
  Department,
  Role,
  PTrailDocument,
  SetupPayload,
  SetupResponse,
  User,
  Workflow,
  NotificationPreferences,
  UserIntegration,
  IntegrationProvider,
  EmailMessagesResponse,
  DriveFilesResponse,
  DriveAttachmentPayload,
  DocumentAttachment,
  EmailMessageItem,
  DriveFileItem,
} from "@/types";

export type {
  UserIntegration,
  IntegrationProvider,
  EmailMessageItem,
  DriveFileItem,
  EmailMessagesResponse,
  DriveFilesResponse,
  DriveAttachmentPayload,
};

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface DocumentFilters {
  status?: string;
  type?: string;
  department_id?: number;
  search?: string;
  page?: number;
}

export async function getOnboardingStatus(): Promise<OnboardingStatus> {
  const { data } = await publicApi.get<OnboardingStatus>("/onboarding/status");
  return data;
}

export async function setupOrganisation(payload: SetupPayload): Promise<SetupResponse> {
  const { data } = await publicApi.post<SetupResponse>("/onboarding/setup", payload);
  return data;
}

export async function getStarterTemplates(): Promise<Record<string, string>> {
  const { data } = await publicApi.get<Record<string, string>>("/onboarding/starter-templates");
  return data;
}

export async function importStarterTemplate(
  type: string,
  clearExisting = false
): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>(
    `/admin/starter-templates/${type}/import`,
    { clear_existing: clearExisting }
  );
  return data;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", { email, password });
  return data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await api.get<User>("/auth/me");
  return data;
}

export async function getDocuments(
  filters: DocumentFilters = {}
): Promise<PaginatedResponse<PTrailDocument>> {
  const { data } = await api.get<PaginatedResponse<PTrailDocument>>("/documents", {
    params: filters,
  });
  return data;
}

export async function getDocumentQueue(
  page = 1
): Promise<PaginatedResponse<PTrailDocument>> {
  const { data } = await api.get<PaginatedResponse<PTrailDocument>>("/documents/queue", {
    params: { page },
  });
  return data;
}

export async function getDocument(id: number): Promise<PTrailDocument> {
  const { data } = await api.get<PTrailDocument>(`/documents/${id}`);
  return data;
}

export async function approveDocument(id: number, comment?: string, roleId?: number): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${id}/approve`, { comment, role_id: roleId });
  return data;
}

export async function rejectDocument(id: number, comment: string, roleId?: number): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${id}/reject`, { comment, role_id: roleId });
  return data;
}

export async function requestRevision(id: number, instructions: string, roleId?: number): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${id}/request-revision`, { instructions, role_id: roleId });
  return data;
}

export async function submitDocument(id: number): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${id}/submit`);
  return data;
}

export async function createDocument(payload: {
  template_id: number;
  title: string;
  body: string;
  field_values?: Record<string, string>;
}): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>("/documents", payload);
  return data;
}

export async function updateDocument(id: number, payload: {
  title?: string;
  body: string;
  field_values?: Record<string, string>;
}): Promise<PTrailDocument> {
  const { data } = await api.patch<PTrailDocument>(`/documents/${id}`, payload);
  return data;
}

export async function createScannedDocument(payload: {
  subject: string;
  department_id: number;
  originating_organisation: string;
  original_document_date: string;
  original_reference_no?: string;
}): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>("/documents/scanned", payload);
  return data;
}

export async function addAttachment(documentId: number, formData: FormData): Promise<void> {
  await api.post(`/documents/${documentId}/attachments`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export async function deleteAttachment(documentId: number, attachmentId: number): Promise<void> {
  await api.delete(`/documents/${documentId}/attachments/${attachmentId}`);
}

export async function deleteDocument(documentId: number): Promise<void> {
  await api.delete(`/documents/${documentId}`);
}

// ─── Document: Notes ──────────────────────────────────────────────────────────

export interface DocumentNote {
  id: number;
  body: string;
  visibility: "all" | "approvers_only" | "admin_only";
  is_pinned: boolean;
  editable_until?: string | null;
  /** The backend relation is loaded as `user` (not `author`) */
  user: { id: number; name: string };
  created_at: string;
  updated_at: string;
}

export async function getNotes(documentId: number): Promise<DocumentNote[]> {
  const { data } = await api.get<DocumentNote[]>(`/documents/${documentId}/notes`);
  return data;
}

export async function addNote(documentId: number, payload: { body: string; visibility: string }): Promise<DocumentNote> {
  const { data } = await api.post<DocumentNote>(`/documents/${documentId}/notes`, payload);
  return data;
}

export async function updateNote(documentId: number, noteId: number, body: string): Promise<DocumentNote> {
  const { data } = await api.patch<DocumentNote>(`/documents/${documentId}/notes/${noteId}`, { body });
  return data;
}

export async function pinNote(documentId: number, noteId: number): Promise<DocumentNote> {
  const { data } = await api.post<DocumentNote>(`/documents/${documentId}/notes/${noteId}/pin`);
  return data;
}

// ─── Document: Versions & Diff ────────────────────────────────────────────────

export interface DocumentVersion {
  id: number;
  version_number: number;
  body?: string;
  field_values?: Record<string, unknown>;
  change_summary?: string | null;
  created_by?: { id: number; name: string } | null;
  created_at: string;
}

export interface DiffResult {
  from_version: number;
  to_version: number;
  diff: string; // HTML or unified diff string from backend
}

export async function getVersions(documentId: number): Promise<DocumentVersion[]> {
  const { data } = await api.get<DocumentVersion[]>(`/documents/${documentId}/versions`);
  return data;
}

export async function getDiff(documentId: number, from: number, to: number): Promise<DiffResult> {
  const { data } = await api.get<DiffResult>(`/documents/${documentId}/diff`, { params: { from_version: from, to_version: to } });
  return data;
}

// ─── Document: References ─────────────────────────────────────────────────────

export interface DocumentReference {
  id: number;
  referenced_document: { id: number; reference_no: string; title: string; status: string };
  note?: string | null;
  created_at: string;
}

export type ReferenceType = "follow_up" | "implements" | "supersedes" | "responds_to" | "related";

export async function addReference(documentId: number, payload: { referenced_document_id: number; reference_type: ReferenceType; note?: string }): Promise<DocumentReference> {
  const { data } = await api.post<DocumentReference>(`/documents/${documentId}/references`, payload);
  return data;
}

export async function removeReference(documentId: number, referenceId: number): Promise<void> {
  await api.delete(`/documents/${documentId}/references/${referenceId}`);
}

// ─── Document: Funds Verification ────────────────────────────────────────────

export type FundsVerdict = "funds_available" | "funds_unavailable" | "partial_funds";

export async function submitFundsVerification(documentId: number, payload: {
  budget_line: string;
  available_amount: number;
  requested_amount: number;
  verdict: FundsVerdict;
  comments?: string;
}): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${documentId}/funds-verification`, payload);
  return data;
}

// ─── Document: Reversal ───────────────────────────────────────────────────────

export type ReversalType = "send_back" | "full_reset";

export async function reverseDocument(documentId: number, payload: {
  reason: string;
  reversal_type: ReversalType;
  target_step_id?: number | null;
}): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${documentId}/reverse`, payload);
  return data;
}

export async function resubmitDocument(documentId: number): Promise<PTrailDocument> {
  const { data } = await api.post<PTrailDocument>(`/documents/${documentId}/resubmit`);
  return data;
}

// ─── Document: PDF ────────────────────────────────────────────────────────────

export function getPdfDownloadUrl(documentId: number): string {
  const token = getToken() ?? "";
  return `${api.defaults.baseURL}/documents/${documentId}/pdf/download?token=${encodeURIComponent(token)}`;
}

export async function archivePdf(documentId: number): Promise<{ message: string; filename: string }> {
  const { data } = await api.post(`/documents/${documentId}/pdf/archive`);
  return data;
}

// ─── Notifications ────────────────────────────────────────────────────────────

export interface AppNotification {
  id: string;
  type: string;
  data: { message: string; document_id?: number; document_title?: string };
  read_at: string | null;
  created_at: string;
}

export async function getNotifications(): Promise<AppNotification[]> {
  const { data } = await api.get("/notifications");
  if (Array.isArray(data)) return data;
  if (data?.data && Array.isArray(data.data)) return data.data;
  return [];
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.post(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/notifications/read-all");
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const { data } = await api.get<NotificationPreferences>("/notifications/preferences");
  return data;
}

export async function updateNotificationPreferences(
  payload: Partial<NotificationPreferences>
): Promise<{ message: string; preferences: NotificationPreferences }> {
  const { data } = await api.patch<{ message: string; preferences: NotificationPreferences }>(
    "/notifications/preferences",
    payload
  );
  return data;
}

// ─── AI ──────────────────────────────────────────────────────────────────────

export interface DocumentSummary {
  document_id: number;
  summary: string;
}

export async function getDocumentSummary(documentId: number): Promise<DocumentSummary> {
  const { data } = await api.get<DocumentSummary>(`/ai/documents/${documentId}/summary`);
  return data;
}

export async function regenerateDocumentSummary(documentId: number): Promise<DocumentSummary> {
  const { data } = await api.post<DocumentSummary>(`/ai/documents/${documentId}/summary/regenerate`);
  return data;
}

export interface WeeklyInsights {
  insights: string | null;
  message?: string;
}

export async function getWeeklyInsights(): Promise<WeeklyInsights> {
  const { data } = await api.get<WeeklyInsights>("/ai/insights");
  return data;
}

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatResponse {
  answer: string;
  sources?: { document_id: number; reference_no: string; title: string; excerpt?: string }[];
}

/** RAG: ask a question about a specific document. */
export async function askDocument(documentId: number, question: string, history: AiChatMessage[]): Promise<AiChatResponse> {
  try {
    const { data } = await api.post<AiChatResponse>(`/ai/documents/${documentId}/ask`, { question, history });
    return data;
  } catch (error: any) {
    return {
      answer: error?.response?.data?.message ?? "The AI service is temporarily unavailable. Please try again shortly.",
      sources: [],
    };
  }
}

/** RAG: ask a question across the entire organisation knowledge base */
export async function askKnowledgeBase(question: string, history: AiChatMessage[]): Promise<AiChatResponse> {
  try {
    const { data } = await api.post<AiChatResponse>("/ai/ask", { question, history });
    return data;
  } catch (error: any) {
    return {
      answer: error?.response?.data?.message ?? "The AI service is temporarily unavailable. Please try again shortly.",
      sources: [],
    };
  }
}

// ─── Admin: Signatures ───────────────────────────────────────────────────────

export interface UserSignature {
  id: number;
  hash_sha256: string;
  is_active: boolean;
  captured_by?: { id: number; name: string } | null;
  revoked_at?: string | null;
  revocation_reason?: string | null;
  created_at: string;
}

export async function getUserSignatures(userId: number): Promise<UserSignature[]> {
  const { data } = await api.get<UserSignature[]>(`/admin/users/${userId}/signatures`);
  return data;
}

export async function captureSignature(userId: number, signatureData: string): Promise<{ message: string; signature_id: number }> {
  const { data } = await api.post(`/admin/users/${userId}/signatures`, { signature_data: signatureData });
  return data;
}

export async function revokeSignature(userId: number, signatureId: number, reason: string): Promise<void> {
  await api.post(`/admin/users/${userId}/signatures/${signatureId}/revoke`, { reason });
}

// ─── Admin: Workflow Change Logs ─────────────────────────────────────────────

export interface WorkflowChangeLog {
  id: number;
  changed_by: { id: number; name: string } | null;
  reason: string;
  created_at: string;
}

export async function getWorkflowChangeLogs(workflowId: number): Promise<WorkflowChangeLog[]> {
  const { data } = await api.get<WorkflowChangeLog[]>(`/admin/workflows/${workflowId}/change-logs`);
  return data;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface AiBriefing {
  generated_at: string;
  briefing: string;
  summary?: string;
  stats?: Record<string, unknown>;
}

export interface QueueStats {
  pending: number;
  overdue: number;
  approved_today: number;
  rejected_today: number;
}

export async function getAiBriefing(): Promise<AiBriefing> {
  const { data } = await api.get<AiBriefing>("/ai/briefing");
  return {
    generated_at: data.generated_at ?? new Date().toISOString(),
    briefing: data.briefing ?? data.summary ?? "AI briefing unavailable.",
    stats: data.stats,
  };
}

export async function refreshAiBriefing(): Promise<AiBriefing> {
  const { data } = await api.post<AiBriefing>("/ai/briefing/refresh");
  return {
    generated_at: data.generated_at ?? new Date().toISOString(),
    briefing: data.briefing ?? data.summary ?? "AI briefing unavailable.",
    stats: data.stats,
  };
}

export async function getQueueStats(): Promise<QueueStats> {
  // Derived from queue endpoint — backend may expose a dedicated stats endpoint later
  const { data } = await api.get<PaginatedResponse<PTrailDocument>>("/documents/queue", { params: { per_page: 100 } });
  const docs = data.data ?? [];
  const today = new Date().toDateString();
  return {
    pending: docs.filter((d) => d.status === "pending").length,
    overdue: 0, // requires deadline data
    approved_today: docs.filter((d) => d.status === "approved" && new Date(d.updated_at).toDateString() === today).length,
    rejected_today: docs.filter((d) => d.status === "rejected" && new Date(d.updated_at).toDateString() === today).length,
  };
}

// ─── Admin: Users ─────────────────────────────────────────────────────────────

export interface UserFilters { department_id?: number; role_id?: number; is_active?: boolean; page?: number; }

export async function getUsers(filters: UserFilters = {}): Promise<PaginatedResponse<User>> {
  const { data } = await api.get<PaginatedResponse<User>>("/admin/users", { params: filters });
  return data;
}

export async function createUser(payload: {
  name: string;
  email: string;
  department_id: number;
  role_id: number;
  additional_role_ids?: number[];
  org_level_id: number;
}): Promise<{ user: User; temporary_password: string }> {
  const { data } = await api.post("/admin/users", payload);
  return data;
}

export async function updateUser(id: number, payload: Partial<{
  name: string;
  email: string;
  department_id: number;
  role_id: number;
  additional_role_ids: number[];
  org_level_id: number;
}>): Promise<User> {
  const { data } = await api.patch<User>(`/admin/users/${id}`, payload);
  return data;
}

export async function deactivateUser(id: number): Promise<void> {
  await api.post(`/admin/users/${id}/deactivate`);
}

export async function reactivateUser(id: number): Promise<void> {
  await api.post(`/admin/users/${id}/reactivate`);
}

export async function resetUserPassword(id: number): Promise<{ temporary_password: string }> {
  const { data } = await api.post(`/admin/users/${id}/reset-password`);
  return data;
}

// ─── Admin: Roles ─────────────────────────────────────────────────────────────

export type RoleWithCount = Role & { users_count: number };

export async function getRoles(): Promise<RoleWithCount[]> {
  const { data } = await api.get<RoleWithCount[]>("/admin/roles");
  return data;
}

export async function createRole(payload: { name: string; slug: string; description?: string }): Promise<Role> {
  const { data } = await api.post<Role>("/admin/roles", payload);
  return data;
}

export async function updateRole(id: number, payload: Partial<{ name: string; description: string; is_active: boolean }>): Promise<Role> {
  const { data } = await api.patch<Role>(`/admin/roles/${id}`, payload);
  return data;
}

export async function deleteRole(id: number): Promise<void> {
  await api.delete(`/admin/roles/${id}`);
}

// ─── Admin: Departments ───────────────────────────────────────────────────────

export type DepartmentWithMeta = Department & { users_count: number; parent?: { id: number; name: string } | null };

export async function getDepartments(): Promise<DepartmentWithMeta[]> {
  try {
    const { data } = await api.get<DepartmentWithMeta[]>("/departments");
    return data;
  } catch {
    const { data } = await api.get<DepartmentWithMeta[]>("/admin/departments");
    return data;
  }
}

export async function createDepartment(payload: { name: string; code?: string; parent_id?: number | null }): Promise<DepartmentWithMeta> {
  const { data } = await api.post<DepartmentWithMeta>("/admin/departments", payload);
  return data;
}

export async function updateDepartment(id: number, payload: Partial<{ name: string; code: string; parent_id: number | null }>): Promise<DepartmentWithMeta> {
  const { data } = await api.patch<DepartmentWithMeta>(`/admin/departments/${id}`, payload);
  return data;
}

export async function deleteDepartment(id: number): Promise<void> {
  await api.delete(`/admin/departments/${id}`);
}

// ─── Admin: Org Levels ────────────────────────────────────────────────────────

export type OrgLevelWithCount = OrgLevel & { users_count: number };

export async function getOrgLevels(): Promise<OrgLevelWithCount[]> {
  const { data } = await api.get<OrgLevelWithCount[]>("/admin/org-levels");
  return data;
}

export async function createOrgLevel(payload: { title: string; rank: number; can_issue_directives?: boolean }): Promise<OrgLevel> {
  const { data } = await api.post<OrgLevel>("/admin/org-levels", payload);
  return data;
}

export async function updateOrgLevel(id: number, payload: Partial<{ title: string; rank: number; can_issue_directives: boolean }>): Promise<OrgLevel> {
  const { data } = await api.patch<OrgLevel>(`/admin/org-levels/${id}`, payload);
  return data;
}

export async function deleteOrgLevel(id: number): Promise<void> {
  await api.delete(`/admin/org-levels/${id}`);
}

// ─── Admin: Workflows ─────────────────────────────────────────────────────────

export async function getWorkflows(): Promise<(Workflow & { steps_count: number })[]> {
  const { data } = await api.get("/admin/workflows");
  return data;
}

export async function getWorkflow(id: number): Promise<Workflow> {
  const { data } = await api.get<Workflow>(`/admin/workflows/${id}`);
  return data;
}

export interface WorkflowStepPayload {
  name: string;
  order: number;
  assigned_role_id: number;
  step_type: string;
  is_mandatory?: boolean;
  is_parallel?: boolean;
  deadline_hours?: number | null;
  escalation_role_id?: number | null;
  min_org_level_rank?: number | null;
}

export async function createWorkflow(payload: {
  name: string;
  description?: string;
  steps: WorkflowStepPayload[];
}): Promise<Workflow> {
  const { data } = await api.post<Workflow>("/admin/workflows", payload);
  return data;
}

export async function updateWorkflow(id: number, payload: {
  name?: string;
  description?: string;
  reason: string;
  steps?: WorkflowStepPayload[];
}): Promise<Workflow> {
  const { data } = await api.patch<Workflow>(`/admin/workflows/${id}`, payload);
  return data;
}

export interface WorkflowConditionPayload {
  /** The document field name to evaluate (e.g. "total_amount") */
  field: string;
  /** Comparison operator: gt | gte | lt | lte | eq | contains */
  operator: "gt" | "gte" | "lt" | "lte" | "eq" | "contains";
  /** The threshold value to compare against */
  value: string;
  /** Step ID to route to when the condition is TRUE */
  true_next_step_id: number;
  /** Step ID to route to when the condition is FALSE */
  false_next_step_id: number;
}

export async function addWorkflowCondition(
  workflowId: number,
  stepId: number,
  payload: WorkflowConditionPayload
): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>(
    `/admin/workflows/${workflowId}/steps/${stepId}/conditions`,
    payload
  );
  return data;
}

// ─── Admin: Templates ─────────────────────────────────────────────────────────

export interface DocumentTemplate {
  id: number;
  name: string;
  description?: string | null;
  html_layout: string;
  placeholder_fields?: string[] | null;
  required_attachments?: string[] | null;
  workflow_id?: number | null;
  workflow?: { id: number; name: string; version: number } | null;
  is_active: boolean;
  version: number;
  created_at: string;
}

export async function getTemplates(): Promise<DocumentTemplate[]> {
  try {
    const { data } = await api.get<DocumentTemplate[]>("/templates");
    return data;
  } catch {
    const { data } = await api.get<DocumentTemplate[]>("/admin/templates");
    return data;
  }
}

export async function getTemplate(id: number): Promise<DocumentTemplate> {
  try {
    const { data } = await api.get<DocumentTemplate>(`/templates/${id}`);
    return data;
  } catch {
    const { data } = await api.get<DocumentTemplate>(`/admin/templates/${id}`);
    return data;
  }
}

export async function createTemplate(payload: {
  name: string;
  description?: string;
  html_layout: string;
  placeholder_fields?: string[];
  workflow_id?: number | null;
  required_attachments?: string[];
}): Promise<DocumentTemplate> {
  const { data } = await api.post<DocumentTemplate>("/admin/templates", payload);
  return data;
}

export async function updateTemplate(id: number, payload: Partial<{
  name: string;
  description: string;
  html_layout: string;
  placeholder_fields: string[];
  workflow_id: number | null;
  required_attachments: string[];
  is_active: boolean;
}>): Promise<DocumentTemplate> {
  const { data } = await api.patch<DocumentTemplate>(`/admin/templates/${id}`, payload);
  return data;
}

export async function deleteTemplate(id: number): Promise<void> {
  await api.delete(`/admin/templates/${id}`);
}

// ─── Admin: Stamps ────────────────────────────────────────────────────────────

export interface OfficialStamp {
  id: number;
  name: string;
  image_path: string;
  department_id?: number | null;
  department?: { id: number; name: string } | null;
  is_institutional: boolean;
  is_active: boolean;
}

export async function getStamps(): Promise<OfficialStamp[]> {
  const { data } = await api.get<OfficialStamp[]>("/admin/stamps");
  return data;
}

export async function createStamp(formData: FormData): Promise<OfficialStamp> {
  const { data } = await api.post<OfficialStamp>("/admin/stamps", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function updateStamp(id: number, payload: Partial<{
  name: string;
  department_id: number | null;
  is_institutional: boolean;
  is_active: boolean;
}>): Promise<OfficialStamp> {
  const { data } = await api.patch<OfficialStamp>(`/admin/stamps/${id}`, payload);
  return data;
}

export async function deleteStamp(id: number): Promise<void> {
  await api.delete(`/admin/stamps/${id}`);
}

// ─── Admin: Acting Assignments ────────────────────────────────────────────────

export interface ActingAssignment {
  id: number;
  user: { id: number; name: string; email: string };
  org_level: { id: number; title: string; rank: number } | null;
  role: { id: number; name: string; slug: string } | null;
  assigned_by: { id: number; name: string } | null;
  starts_at: string;
  ends_at: string;
  reason?: string | null;
}

export async function getActingAssignments(page = 1): Promise<PaginatedResponse<ActingAssignment>> {
  const { data } = await api.get("/admin/acting-assignments", { params: { page } });
  // Laravel paginate() can return meta at root level or nested — normalise both shapes
  if (data.meta) return data;
  return {
    data: data.data,
    meta: {
      current_page: data.current_page,
      last_page: data.last_page,
      per_page: data.per_page,
      total: data.total,
    },
  };
}

export async function createActingAssignment(payload: {
  user_id: number;
  org_level_id: number;
  role_id?: number | null;
  starts_at: string;
  ends_at: string;
  reason?: string;
}): Promise<ActingAssignment> {
  const { data } = await api.post<ActingAssignment>("/admin/acting-assignments", payload);
  return data;
}

export async function deleteActingAssignment(id: number): Promise<void> {
  await api.delete(`/admin/acting-assignments/${id}`);
}

// ─── Admin: Audit Log ────────────────────────────────────────────────────────

export interface AuditLogEntry {
  id: number;
  event_type: string;
  entity_type: string | null;
  entity_id: number | null;
  user: { id: number; name: string; email: string } | null;
  ip_address: string | null;
  checksum: string | null;
  created_at: string;
}

export interface AuditLogFilters {
  from?: string;
  to?: string;
  event_type?: string;
  entity_type?: string;
  user_id?: number;
  page?: number;
}

export async function getAuditLog(filters: AuditLogFilters = {}): Promise<PaginatedResponse<AuditLogEntry>> {
  const { data } = await api.get("/admin/audit-log", { params: filters });
  if (data.meta) return data;
  return {
    data: data.data,
    meta: {
      current_page: data.current_page,
      last_page: data.last_page,
      per_page: data.per_page,
      total: data.total,
    },
  };
}

export interface OrgSettings {
  name: string;
  short_name?: string | null;
  tagline?: string | null;
  timezone: string;
  country?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  primary_colour?: string | null;
  document_ref_prefix?: string | null;
  max_attachment_size_mb?: number | null;
  has_logo: boolean;
  is_configured: boolean;
}

export async function getOrgSettings(): Promise<OrgSettings> {
  const client = getToken() ? api : publicApi;
  const { data } = await client.get<OrgSettings>("/admin/settings");
  return data;
}

export async function updateOrgSettings(payload: Partial<Omit<OrgSettings, "has_logo" | "is_configured">>): Promise<OrgSettings> {
  const { data } = await api.patch<OrgSettings>("/admin/settings", payload);
  return data;
}

// ─── Connected Integrations (Google Drive, Gmail, Outlook, OneDrive) ──────────

export async function getUserIntegrations(): Promise<UserIntegration[]> {
  const { data } = await api.get<UserIntegration[]>("/integrations");
  return data;
}

export interface ConnectIntegrationPayload {
  account_email?: string;
  display_name?: string;
  access_token?: string;
  refresh_token?: string;
  code?: string;
  redirect_uri?: string;
  metadata?: Record<string, any>;
}

export async function connectIntegration(
  provider: IntegrationProvider,
  payload?: ConnectIntegrationPayload
): Promise<UserIntegration> {
  const { data } = await api.post<UserIntegration>(`/integrations/${provider}/connect`, payload ?? {});
  return data;
}

export async function disconnectIntegration(provider: IntegrationProvider): Promise<{ message: string }> {
  const { data } = await api.delete<{ message: string }>(`/integrations/${provider}`);
  return data;
}

export async function getEmailMessages(provider: string = "gmail"): Promise<EmailMessagesResponse> {
  const endpoint = provider === "gmail" ? "/integrations/email/messages" : `/integrations/${provider}/messages`;
  const { data } = await api.get<EmailMessagesResponse>(endpoint);
  return data;
}

export async function getDriveFiles(provider: string = "google_drive"): Promise<DriveFilesResponse> {
  const endpoint = provider === "google_drive" ? "/integrations/drive/files" : `/integrations/${provider}/files`;
  const { data } = await api.get<DriveFilesResponse>(endpoint);
  return data;
}

export async function attachFromDrive(
  documentId: number,
  payload: DriveAttachmentPayload
): Promise<DocumentAttachment> {
  const { data } = await api.post<DocumentAttachment>(`/documents/${documentId}/attachments/from-drive`, payload);
  return data;
}
