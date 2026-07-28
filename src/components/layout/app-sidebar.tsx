"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { visibleSections } from "@/lib/nav-config";
import { useAuth } from "@/lib/auth-context";
import { useOrgBranding } from "@/components/layout/org-theme-provider";
import { LogOut, ChevronsUpDown } from "lucide-react";

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { name, short_name, tagline, has_logo, logoUrl } = useOrgBranding();
  const sections = visibleSections(user?.role?.slug);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <Sidebar>
      <SidebarHeader className="border-b px-4 py-3.5">
        <div className="flex items-center gap-3">
          {has_logo && logoUrl ? (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background shadow-sm">
              <img src={logoUrl} alt={name} className="h-full w-full object-contain p-0.5" />
            </div>
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              {(short_name ?? name ?? "PT").slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{name}</div>
            {(tagline ?? short_name) && (
              <div className="truncate text-[11px] text-muted-foreground leading-tight">
                {tagline ?? short_name}
              </div>
            )}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-2">
        {sections.map((section) => (
          <SidebarGroup key={section.label} className="mb-1">
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        render={<Link href={item.href} />}
                        isActive={active}
                        className="gap-2.5 rounded-md text-sm font-medium"
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t px-3 py-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted/60 transition-colors">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium leading-tight">{user?.name}</div>
            <div className="truncate text-[11px] text-muted-foreground leading-tight">
              {user?.role?.name ?? "—"}
            </div>
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </div>
        <SidebarMenuButton
          onClick={logout}
          className="mt-1 gap-2.5 text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/5"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Log out</span>
        </SidebarMenuButton>
      </SidebarFooter>
    </Sidebar>
  );
}
