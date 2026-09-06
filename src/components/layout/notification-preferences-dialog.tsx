"use client";

import { useEffect, useState } from "react";
import { Mail, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from "@/lib/endpoints";
import type { NotificationPreferences } from "@/types";

interface NotificationPreferencesDialogProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationPreferencesDialog({
  open,
  onClose,
}: NotificationPreferencesDialogProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<Partial<NotificationPreferences>>({
    email_on_assignment: true,
    email_on_approval: true,
    email_on_rejection: true,
    email_on_revision: true,
    email_on_note: false,
    email_on_deadline: true,
    email_on_reversal: true,
    digest_hour: 7,
  });

  useEffect(() => {
    if (open) {
      setLoading(true);
      getNotificationPreferences()
        .then((data) => setPrefs(data))
        .catch(() => toast.error("Could not load email notification preferences."))
        .finally(() => setLoading(false));
    }
  }, [open]);

  async function handleSave() {
    setSaving(true);
    try {
      await updateNotificationPreferences(prefs);
      toast.success("Daily email digest preferences saved.");
      onClose();
    } catch {
      toast.error("Failed to update preferences.");
    } finally {
      setSaving(false);
    }
  }

  const toggle = (key: keyof NotificationPreferences) => {
    setPrefs((p) => ({ ...p, [key]: !p[key] }));
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Mail className="h-4 w-4 text-primary" />
            Email Notification Digest Preferences
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Loading preferences…
          </div>
        ) : (
          <div className="space-y-4 py-2 text-xs">
            <div className="rounded-md bg-muted/40 p-3 border text-muted-foreground space-y-1">
              <p className="font-medium text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                Daily Digest Delivery
              </p>
              <p>
                Workflow updates are batched into a daily morning digest email sent directly to your registered hospital email.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">Include in Daily Digest:</Label>
              <div className="space-y-2 rounded-lg border p-3 bg-card">
                {[
                  { key: "email_on_assignment", label: "Document Assigned to My Queue", desc: "When a document moves to a step assigned to any of your roles." },
                  { key: "email_on_approval", label: "Document Approvals", desc: "When a document you created is approved at any step." },
                  { key: "email_on_rejection", label: "Document Rejections", desc: "When a document you created or reviewed is rejected." },
                  { key: "email_on_revision", label: "Revision Requests", desc: "When an approver returns your document for changes." },
                  { key: "email_on_deadline", label: "Step Deadlines & Escalations", desc: "When pending documents approach or pass their deadline." },
                  { key: "email_on_reversal", label: "Administrative Reversals", desc: "When a document is administratively moved back." },
                  { key: "email_on_note", label: "Document Notes & Comments", desc: "When inline notes are added to documents you are involved with." },
                ].map(({ key, label, desc }) => {
                  const isChecked = !!prefs[key as keyof NotificationPreferences];
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-2.5 cursor-pointer py-1 select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggle(key as keyof NotificationPreferences)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-foreground leading-none">{label}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="digest_hour" className="text-xs font-semibold">
                Daily Send Time (EAT)
              </Label>
              <div className="flex items-center gap-2">
                <select
                  id="digest_hour"
                  value={prefs.digest_hour ?? 7}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, digest_hour: Number(e.target.value) }))
                  }
                  className="rounded-md border border-input bg-background px-3 py-1.5 text-xs shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {Array.from({ length: 24 }).map((_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00 EAT
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-muted-foreground">
                  (Hospital standard is 07:00 EAT before morning ward rounds)
                </span>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving || loading}>
            {saving ? "Saving…" : "Save Preferences"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
