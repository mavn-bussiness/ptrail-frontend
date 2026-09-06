// Mirrors app/Http/Resources/*.php — keep these in sync with the Laravel side.

export interface Role {
  id: number;
  name: string;
  slug: string; // e.g. "super_admin", "auditor" — otherwise org-defined
  description?: string;
  permissions?: string[];
  is_active?: boolean;
}

export interface OrgLevel {
  id: number;
  title: string;
  rank: number;
  can_issue_directives?: boolean;
}

export interface Department {
  id: number;
  name: string;
  code?: string;
  parent_id?: number | null;
}

export interface UserRoleAssignment {
  id: number;
  name: string;
  slug: string;
  is_primary: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  department?: { id: number; name: string } | null;
  role?: { id: number; name: string; slug: string } | null;
  roles?: UserRoleAssignment[];
  org_level?: { id: number; title: string; rank: number } | null;
  has_signature?: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  user_id: number;
  email_on_assignment: boolean;
  email_on_approval: boolean;
  email_on_rejection: boolean;
  email_on_revision: boolean;
  email_on_note: boolean;
  email_on_deadline: boolean;
  email_on_reversal: boolean;
  digest_hour: number;
  updated_at?: string;
}

export type WorkflowStepType = "approval" | "review" | "funds_verification" | string;

export interface WorkflowStep {
  id: number;
  name: string;
  order: number;
  step_type: WorkflowStepType;
  is_mandatory: boolean;
  is_parallel: boolean;
  deadline_hours?: number | null;
  min_org_level_rank?: number | null;
  assigned_role?: { id: number; name: string; slug: string } | null;
  escalation_role?: { id: number; name: string } | null;
}

export interface Workflow {
  id: number;
  name: string;
  description?: string;
  version: number;
  is_active: boolean;
  steps?: WorkflowStep[];
}

export interface DocumentApproval {
  id: number;
  action: string; // "approve" | "reject" | "request_revision" | ...
  comment?: string | null;
  is_void: boolean;
  void_reason?: string | null;
  is_acting: boolean;
  acting_role_title?: string | null;
  signature_snapshot_path?: string | null;
  user: { id: number; name: string };
  step: { id: number; name: string };
  created_at: string;
}

export interface DocumentAttachment {
  id: number;
  file_name: string;
  mime_type: string;
  file_size: number;
  source: string;
  external_id?: string | null;
  external_url?: string | null;
}

export type IntegrationProvider = "gmail" | "outlook" | "google_drive" | "onedrive";

export interface UserIntegration {
  id: number;
  user_id: number;
  provider: IntegrationProvider;
  account_email?: string | null;
  display_name?: string | null;
  status: "connected" | "disconnected" | string;
  created_at: string;
  updated_at: string;
}

export interface EmailMessageItem {
  id: string;
  from: string;
  subject: string;
  snippet: string;
  received_at: string;
}

export interface EmailMessagesResponse {
  provider: string;
  connected_account: string;
  count: number;
  items: EmailMessageItem[];
}

export interface DriveFileItem {
  id: string;
  name: string;
  mime_type: string;
  size: number;
  web_view_link: string;
}

export interface DriveFilesResponse {
  provider: string;
  connected_account: string;
  count: number;
  items: DriveFileItem[];
}

export interface DriveAttachmentPayload {
  drive_file_id: string;
  drive_file_name: string;
  drive_file_url?: string;
  mime_type?: string;
  file_size?: number;
}

export interface PTrailDocument {
  id: number;
  reference_no: string;
  title: string;
  type: string;
  status: string; // driven by current workflow step, not a fixed enum
  ai_summary?: string | null;
  creator?: { id: number; name: string };
  department?: { id: number; name: string };
  workflow?: { id: number; name: string; version: number } | null;
  current_step?: {
    id: number;
    name: string;
    step_type: string;
    role: { id: number; name: string } | null;
  } | null;
  latest_version?: {
    version_number: number;
    body?: string;
    field_values?: Record<string, unknown>;
    created_at: string;
  } | null;
  approvals?: DocumentApproval[];
  attachments?: DocumentAttachment[];
  references?: {
    id: number;
    referenced_document: { id: number; reference_no: string; title: string; status: string };
    note?: string | null;
  }[];
  created_at: string;
  updated_at: string;
}

export interface OnboardingStatus {
  is_configured: boolean;
  organisation_name: string | null;
  starter_templates: Record<string, unknown>;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type StarterTemplateKey =
  | "hospital"
  | "government"
  | "corporate"
  | "ngo"
  | "education"
  | "legal";

export interface SetupPayload {
  organisation_name: string;
  short_name?: string;
  tagline?: string;
  timezone: string;
  country?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  primary_colour?: string;
  document_ref_prefix?: string;
  max_attachment_size_mb?: number;
  admin_name: string;
  admin_email: string;
  admin_password: string;
  admin_password_confirmation: string;
  starter_template?: StarterTemplateKey | "";
}

export interface SetupResponse {
  message: string;
  organisation_name: string;
}
