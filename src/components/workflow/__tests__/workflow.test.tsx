import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorkflowProvider, useWorkflow } from "../workflow-context";
import { ViewBar } from "../view-bar";
import { DocumentTableView } from "../document-table-view";
import { DocumentDetailDrawer } from "../document-detail-drawer";
import { BottomDocumentTray } from "../bottom-document-tray";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/documents",
}));

// Mock endpoints
vi.mock("@/lib/endpoints", () => ({
  getDocuments: vi.fn().mockResolvedValue({
    data: [
      {
        id: 101,
        reference_no: "INV-2026-0042",
        title: "AWS Cloud Infrastructure",
        type: "invoice",
        status: "pending",
        creator: { id: 5, name: "Alex Rivera" },
        department: { id: 1, name: "Finance & Accounting" },
        workflow: { id: 1, name: "Vendor Invoices", version: 1 },
        current_step: {
          id: 1,
          name: "Technical Procurement Verification",
          step_type: "review",
          role: { id: 2, name: "Finance Director" },
        },
        latest_version: { version_number: 2, body: "Invoice content" },
        approvals: [],
        created_at: "2026-09-02T08:30:00Z",
        updated_at: "2026-09-05T09:15:00Z",
      },
      {
        id: 102,
        reference_no: "CON-2026-0108",
        title: "Master Services Agreement",
        type: "contract",
        status: "pending",
        creator: { id: 7, name: "Tariq Mansour" },
        department: { id: 2, name: "Legal & Compliance" },
        workflow: { id: 2, name: "Commercial Contracts", version: 1 },
        created_at: "2026-09-01T11:00:00Z",
        updated_at: "2026-09-05T08:45:00Z",
      },
      {
        id: 103,
        reference_no: "CMP-2026-0089",
        title: "ISO 27001 Annual Recertification",
        type: "compliance_approval",
        status: "approved",
        creator: { id: 4, name: "Tariq Mansour" },
        department: { id: 2, name: "Legal & Compliance" },
        workflow: { id: 3, name: "Regulatory Filings", version: 1 },
        created_at: "2026-08-20T10:00:00Z",
        updated_at: "2026-09-01T14:30:00Z",
      },
    ],
  }),
  getDepartments: vi.fn().mockResolvedValue([
    { id: 1, name: "Finance & Accounting", code: "FIN", users_count: 1 },
    { id: 2, name: "Legal & Compliance", code: "LEG", users_count: 1 },
  ]),
  getWorkflows: vi.fn().mockResolvedValue([]),
  getOrgSettings: vi.fn().mockResolvedValue({
    name: "Acme Global HQ",
    short_name: "acme-hq",
    timezone: "UTC",
    has_logo: false,
    is_configured: true,
  }),
}));

import { KanbanView } from "../kanban-view";
import { CalendarView } from "../calendar-view";
import { DailyIntelligenceBriefingModal } from "../daily-intelligence-briefing-modal";

function TestWorkflowContent() {
  const { viewMode, setIntelligenceBriefingOpen } = useWorkflow();
  return (
    <>
      <button onClick={() => setIntelligenceBriefingOpen(true)}>Open Briefing Modal</button>
      <ViewBar />
      {viewMode === "list" && <DocumentTableView />}
      {viewMode === "kanban" && <KanbanView />}
      {viewMode === "calendar" && <CalendarView />}
      <DocumentDetailDrawer />
      <BottomDocumentTray />
      <DailyIntelligenceBriefingModal />
    </>
  );
}

function TestWorkflowApp() {
  return (
    <WorkflowProvider>
      <TestWorkflowContent />
    </WorkflowProvider>
  );
}

describe("Document Workflow Management System", () => {
  it("renders ViewBar with breadcrumbs and view switcher", async () => {
    render(<TestWorkflowApp />);

    expect(await screen.findByText("Acme Global HQ")).toBeInTheDocument();
    expect(screen.getByText("List")).toBeInTheDocument();
    expect(screen.getByText("Kanban")).toBeInTheDocument();
    expect(screen.getByText("Calendar")).toBeInTheDocument();
    expect(screen.getByText("Timeline")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Filter title or ref…")).toBeInTheDocument();
  });

  it("renders high-density table with grouped status sections and documents", async () => {
    render(<TestWorkflowApp />);

    // Check status group headers
    expect(await screen.findByText("In Review / Pending Approval")).toBeInTheDocument();
    expect(screen.getByText("Approved Documents")).toBeInTheDocument();

    // Check document reference numbers
    expect(screen.getByText("INV-2026-0042")).toBeInTheDocument();
    expect(screen.getByText("CON-2026-0108")).toBeInTheDocument();
    expect(screen.getByText("CMP-2026-0089")).toBeInTheDocument();
  });

  it("opens DocumentDetailDrawer when clicking a document reference and shows two-pane details", async () => {
    render(<TestWorkflowApp />);

    const docRef = await screen.findByText("INV-2026-0042");
    fireEvent.click(docRef);

    // Document header in drawer
    expect(screen.getByText("Document Content Preview")).toBeInTheDocument();
    expect(screen.getByText("Metadata & Custom Attributes")).toBeInTheDocument();
    expect(screen.getByText("Sign-Off Checklist & Review Gates")).toBeInTheDocument();

    // Sign-off step in left pane
    expect(screen.getAllByText("Technical Procurement Verification")[0]).toBeInTheDocument();


    // Discussion / Notes tab in right pane
    expect(screen.getAllByText(/Discussion/i)[0]).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Add an internal note/i)).toBeInTheDocument();

  });

  it("minimizes active document to bottom tray", async () => {
    render(<TestWorkflowApp />);

    // Open drawer
    const docRef = await screen.findByText("INV-2026-0042");
    fireEvent.click(docRef);

    // Click minimize button
    const minimizeBtn = screen.getByTitle("Minimize to bottom document tray");
    fireEvent.click(minimizeBtn);

    // Should appear in bottom tray
    expect(screen.getByText(/Tray/i)).toBeInTheDocument();
    expect(screen.getByTitle(/Restore INV-2026-0042/i)).toBeInTheDocument();
  });

  it("switches to Kanban view and toggles between Adaptive and Full height", async () => {
    render(<TestWorkflowApp />);

    // Switch to Kanban
    const kanbanTab = screen.getByRole("button", { name: /kanban/i });
    fireEvent.click(kanbanTab);

    // Height controls
    expect(screen.getByText("Height")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /adaptive/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /full/i })).toBeInTheDocument();

    // Toggle to full height
    fireEvent.click(screen.getByRole("button", { name: /full/i }));
    // Toggle back to adaptive
    fireEvent.click(screen.getByRole("button", { name: /adaptive/i }));

    // Stage columns
    expect(screen.getByText("In Review / Approval Queue")).toBeInTheDocument();
    expect(screen.getByText("Approved & Cleared")).toBeInTheDocument();
  });

  it("switches to Calendar view and displays ClickUp-style controls and backlog", async () => {
    render(<TestWorkflowApp />);

    // Switch to Calendar
    const calendarTab = screen.getByRole("button", { name: /calendar/i });
    fireEvent.click(calendarTab);

    // ClickUp navigation controls
    expect(screen.getByRole("button", { name: /today/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /month/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /week/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^day$/i })).toBeInTheDocument();

    // Backlog Tray
    expect(screen.getByText("Document Backlog")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search backlog…")).toBeInTheDocument();

    // Switch to Week view
    fireEvent.click(screen.getByRole("button", { name: /week/i }));
    // Switch to Day view
    fireEvent.click(screen.getByRole("button", { name: /^day$/i }));
    expect(screen.getByText(/Agenda For/i)).toBeInTheDocument();
  });

  it("opens DailyIntelligenceBriefingModal and displays executive intelligence synthesis", async () => {
    render(<TestWorkflowApp />);

    const openBtn = screen.getByText("Open Briefing Modal");
    fireEvent.click(openBtn);

    expect(await screen.findByText(/Operational Status & Decision Priorities/i)).toBeInTheDocument();
    expect(screen.getByText("Executive Digest")).toBeInTheDocument();
    expect(screen.getByText("Pending Review")).toBeInTheDocument();
    expect(screen.getByText("Urgent Escalations")).toBeInTheDocument();
    expect(screen.getByText(/Department Queue Density/i)).toBeInTheDocument();
    expect(screen.getByText(/Audit & Signature Readiness/i)).toBeInTheDocument();
  });
});

