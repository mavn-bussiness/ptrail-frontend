import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  FileText,
  ListChecks,
  Users,
  ShieldCheck,
  Building2,
  Layers,
  Workflow,
  FileStack,
  Stamp,
  UserCog,
  ScrollText,
  Settings,
  Sparkles,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  // Omit to show for every authenticated user. Matches RequireRole slugs exactly.
  roles?: string[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
  roles?: string[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Documents", href: "/documents", icon: FileText },
      { label: "My Queue", href: "/documents?status=pending", icon: ListChecks },
    ],
  },
  {
    label: "Administration",
    roles: ["super_admin"],
    items: [
      { label: "Users", href: "/admin/users", icon: Users },
      { label: "Roles", href: "/admin/roles", icon: ShieldCheck },
      { label: "Departments", href: "/admin/departments", icon: Building2 },
      { label: "Org Levels", href: "/admin/org-levels", icon: Layers },
      { label: "Workflows", href: "/admin/workflows", icon: Workflow },
      { label: "Templates", href: "/admin/templates", icon: FileStack },
      { label: "Stamps", href: "/admin/stamps", icon: Stamp },
      { label: "Acting Assignments", href: "/admin/acting-assignments", icon: UserCog },
      { label: "AI Insights", href: "/admin/ai-insights", icon: Sparkles },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
  {
    label: "Oversight",
    roles: ["super_admin", "auditor"],
    items: [{ label: "Audit Log", href: "/audit-log", icon: ScrollText }],
  },
];

export function visibleSections(roleSlug?: string | null): NavSection[] {
  return NAV_SECTIONS.filter((s) => !s.roles || (roleSlug && s.roles.includes(roleSlug)))
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => !i.roles || (roleSlug && i.roles.includes(roleSlug))),
    }))
    .filter((s) => s.items.length > 0);
}
