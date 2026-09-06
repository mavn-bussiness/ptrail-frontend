"use client";

import { useEffect, useState, useCallback } from "react";
import { Bell, X, Check, CheckCheck, ExternalLink, Settings } from "lucide-react";
import Link from "next/link";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type AppNotification,
} from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { NotificationPreferencesDialog } from "./notification-preferences-dialog";

// ─── Notifications Panel ──────────────────────────────────────────────────────
// Slide-over panel that fetches and displays real notifications from the Laravel
// backend. Triggered by the bell icon in the topbar.

interface NotificationsPanelProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationsPanel({ open, onClose }: NotificationsPanelProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch {
      // silently fail — backend may be offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id).catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead().catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
    );
  };

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20 dark:bg-black/40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-[360px] max-w-full flex flex-col bg-background border-l border-border shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Notifications</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-pink-500 text-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPrefsOpen(true)}
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="Email Digest Preferences"
            >
              <Settings className="h-4 w-4" />
            </button>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>All read</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-16 rounded-lg bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8 gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Bell className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">All caught up!</p>
              <p className="text-xs text-muted-foreground">No notifications yet. Document activity will appear here.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((n) => {
                const isUnread = !n.read_at;
                const docId = n.data?.document_id;
                const docTitle = n.data?.document_title;
                const message = n.data?.message || "New notification";
                const ts = new Date(n.created_at).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 p-3.5 transition-colors ${
                      isUnread
                        ? "bg-primary/5 dark:bg-primary/8 hover:bg-primary/10"
                        : "hover:bg-muted/40"
                    }`}
                  >
                    {/* Unread indicator */}
                    <div className="mt-1.5 shrink-0">
                      {isUnread ? (
                        <span className="block h-2 w-2 rounded-full bg-primary" />
                      ) : (
                        <span className="block h-2 w-2 rounded-full bg-transparent" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs leading-snug ${isUnread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                        {message}
                      </p>
                      {docTitle && (
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {docTitle}
                        </p>
                      )}
                      <p className="text-[10px] text-muted-foreground/70 mt-1">{ts}</p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {docId && (
                        <Link
                          href={`/documents/${docId}`}
                          onClick={onClose}
                          className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          title="Open document"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      {isUnread && (
                        <button
                          onClick={() => handleMarkRead(n.id)}
                          className="rounded p-1 text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors"
                          title="Mark as read"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="border-t border-border p-3 bg-card">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs"
              onClick={() => {
                load();
              }}
            >
              Refresh
            </Button>
          </div>
        )}
      </div>

      <NotificationPreferencesDialog
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
      />
    </>
  );
}

// ─── Bell button with unread badge ───────────────────────────────────────────
// Use this as the topbar notification trigger — it polls for unread count.

interface NotificationBellProps {
  onClick: () => void;
}

export function NotificationBell({ onClick }: NotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchCount = useCallback(async () => {
    try {
      const data = await getNotifications();
      setUnreadCount(data.filter((n) => !n.read_at).length);
    } catch {
      // silently ignore
    }
  }, []);

  useEffect(() => {
    fetchCount();
    // Poll every 30 seconds
    const interval = setInterval(fetchCount, 30_000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  return (
    <button
      onClick={onClick}
      className="relative flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted dark:hover:bg-white/10 hover:text-foreground transition-colors"
      title="Notifications"
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-pink-500 px-0.5 text-[8px] font-bold text-white ring-1 ring-background dark:ring-[#101114]">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}
