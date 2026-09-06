import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DashboardPage from "../page";
import { WorkflowProvider } from "@/components/workflow/workflow-context";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/dashboard",
}));

// Mock auth context
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: 2,
      name: "Marcus Vance",
      email: "marcus.vance@acme.corp",
      role: { name: "Finance Director", slug: "finance_director" },
      department: { id: 1, name: "Finance & Accounting" },
    },
    logout: vi.fn(),
  }),
  useOptionalAuth: () => ({
    user: {
      id: 2,
      name: "Marcus Vance",
      email: "marcus.vance@acme.corp",
      role: { name: "Finance Director", slug: "finance_director" },
      department: { id: 1, name: "Finance & Accounting" },
    },
    logout: vi.fn(),
  }),
}));

// Mock endpoints
vi.mock("@/lib/endpoints", () => ({
  getDocuments: vi.fn().mockResolvedValue({ data: [] }),
  getDepartments: vi.fn().mockResolvedValue([]),
  getWorkflows: vi.fn().mockResolvedValue([]),
  getAiBriefing: vi.fn().mockResolvedValue({
    generated_at: "2026-09-05T10:00:00Z",
    briefing: "All financial queue operations are running normally.",
  }),
}));

describe("Dashboard Command Center", () => {
  it("renders executive header with greeting and department", async () => {
    render(
      <WorkflowProvider>
        <DashboardPage />
      </WorkflowProvider>
    );

    expect(screen.getByText(/Good day, Marcus/i)).toBeInTheDocument();
    expect(screen.getByText(/Finance Director/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Finance & Accounting/i).length).toBeGreaterThan(0);
  });

  it("renders KPI metrics strip and urgent action queue", async () => {
    render(
      <WorkflowProvider>
        <DashboardPage />
      </WorkflowProvider>
    );

    expect(screen.getByText(/Pending in Queue/i)).toBeInTheDocument();
    expect(screen.getByText(/SLA At-Risk \/ Overdue/i)).toBeInTheDocument();
    expect(screen.getByText(/Cleared & Stamped/i)).toBeInTheDocument();
    expect(screen.getByText(/Action Required: Urgent Sign-Off Queue/i)).toBeInTheDocument();
  });

  it("renders AI intelligence briefing and workflow launchpad", async () => {
    render(
      <WorkflowProvider>
        <DashboardPage />
      </WorkflowProvider>
    );

    expect(screen.getByText(/AI Daily Intelligence Briefing/i)).toBeInTheDocument();
    expect(screen.getByText(/Workflow Launchpad/i)).toBeInTheDocument();
    expect(screen.getByText(/Vendor Invoice Requisition/i)).toBeInTheDocument();
    expect(screen.getByText(/Commercial Contract Review/i)).toBeInTheDocument();
  });
});
