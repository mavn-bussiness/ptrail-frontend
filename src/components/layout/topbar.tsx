"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Check } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  getNotifications, markNotificationRead, markAllNotificationsRead,
} from "@/lib/endpoints";
import type { AppNotification } from "@/lib/endpoints";

function titleFromPath(pathname: string): string {
  const segment = pathname.split("/").filter(Boolean).pop() ?? "Dashboard";
  return segment.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getNotifications().then(setNotifications).catch(() => {});
    const id = setInterval(() => {
      getNotifications().then(setNotifications).catch(() => {});
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unread = notifications.filter((n) => !n.read_at).length;

  async function handleRead(n: AppNotification) {
    if (!n.read_at) {
      await markNotificationRead(n.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x))
      );
    }
    if (n.data.document_id) {
      setOpen(false);
      router.push(`/documents/${n.data.document_id}`);
    }
  }

  async function markAll() {
    await markAllNotificationsRead().catch(() => {});
    setNotifications((prev) =>
      prev.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() }))
    );
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <Separator orientation="vertical" className="h-5" />
      <h1 className="flex-1 text-sm font-semibold tracking-tight">{titleFromPath(pathname)}</h1>

      {/* Notifications */}
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl border bg-background shadow-xl">
            <div className="flex items-center justify-between border-b px-4 py-2.5">
              <span className="text-sm font-semibold">Notifications</span>
              {unread > 0 && (
                <button
                  onClick={markAll}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Check className="h-3 w-3" />
                  Mark all read
                </button>
              )}
            </div>
            <ul className="max-h-[360px] overflow-y-auto divide-y">
              {notifications.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                  You're all caught up!
                </li>
              ) : (
                notifications.map((n) => (
                  <li
                    key={n.id}
                    onClick={() => handleRead(n)}
                    className={`flex gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                      !n.read_at ? "bg-primary/5" : ""
                    }`}
                  >
                    <div className="mt-1 flex h-2 w-2 shrink-0 items-start">
                      {!n.read_at && (
                        <span className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs leading-snug">{n.data.message}</p>
                      {n.data.document_title && (
                        <p className="truncate text-xs text-muted-foreground">
                          {n.data.document_title}
                        </p>
                      )}
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}
