"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  HardDrive,
  ExternalLink,
  Check,
  Search,
  Loader2,
  AlertCircle,
  Link2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  getUserIntegrations,
  connectIntegration,
  getDriveFiles,
  attachFromDrive,
} from "@/lib/endpoints";
import type { DriveFileItem, UserIntegration } from "@/types";
import { useAuth } from "@/lib/auth-context";
import { GoogleDriveIcon, GoogleIcon } from "@/components/illustrations";

interface DrivePickerDialogProps {
  documentId: number;
  open: boolean;
  onClose: () => void;
  onAttached: () => void;
}

function getFileIcon(mimeType: string) {
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel")) {
    return <FileSpreadsheet className="h-5 w-5 text-emerald-500 shrink-0" />;
  }
  if (mimeType.includes("pdf")) {
    return <FileText className="h-5 w-5 text-red-500 shrink-0" />;
  }
  return <FileCode className="h-5 w-5 text-blue-500 shrink-0" />;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function DrivePickerDialog({
  documentId,
  open,
  onClose,
  onAttached,
}: DrivePickerDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState<DriveFileItem | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedFile(null);
    setSearch("");
    checkAndLoadFiles();
  }, [open]);

  async function checkAndLoadFiles() {
    setLoading(true);
    try {
      const integrations = await getUserIntegrations();
      const drive = integrations.find((i) => i.provider === "google_drive" && i.status === "connected");

      if (!drive) {
        setDriveConnected(false);
        setLoading(false);
        return;
      }

      setDriveConnected(true);
      const res = await getDriveFiles("google_drive");
      setFiles(res.items);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to fetch Google Drive files.");
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickConnect() {
    setConnecting(true);
    try {
      await connectIntegration("google_drive", {
        account_email: user?.email,
        display_name: user?.name,
      });
      toast.success("Google Drive connected successfully!");
      setDriveConnected(true);
      const res = await getDriveFiles("google_drive");
      setFiles(res.items);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to connect Google Drive.");
    } finally {
      setConnecting(false);
    }
  }

  async function handleAttach() {
    if (!selectedFile) {
      toast.error("Please select a file to attach.");
      return;
    }

    setAttaching(true);
    try {
      await attachFromDrive(documentId, {
        drive_file_id: selectedFile.id,
        drive_file_name: selectedFile.name,
        drive_file_url: selectedFile.web_view_link,
        mime_type: selectedFile.mime_type,
        file_size: selectedFile.size,
      });

      toast.success(`Attached "${selectedFile.name}" from Google Drive.`);
      onAttached();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to attach file from Drive.");
    } finally {
      setAttaching(false);
    }
  }

  const filteredFiles = files.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-base font-semibold">
            <GoogleDriveIcon className="h-5 w-5 shrink-0" />
            Attach File from Google Drive
          </DialogTitle>
          <DialogDescription className="text-xs">
            Select an existing file in your connected Google Drive to link it as a document attachment.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-xs">Connecting to Google Drive…</p>
          </div>
        ) : driveConnected === false ? (
          <div className="py-8 px-4 flex flex-col items-center text-center space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border bg-muted/40 dark:bg-white/5 shadow-xs">
              <GoogleDriveIcon className="h-8 w-8 shrink-0" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-sm">Google Drive is Not Connected</h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Connect your Google Drive account ({user?.email}) to browse and attach cloud files directly into PTrail workflows.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Button
                type="button"
                onClick={() => {
                  const clientId =
                    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
                    "426743223291-oe3eap4ssgdttb65dv4vg5qcisoq14g6.apps.googleusercontent.com";
                  const redirectUri = `${window.location.origin}/integrations`;
                  const scope =
                    "https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile";
                  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
                    clientId
                  )}&redirect_uri=${encodeURIComponent(
                    redirectUri
                  )}&response_type=token&scope=${encodeURIComponent(
                    scope
                  )}&state=google_drive&include_granted_scopes=true`;
                }}
                size="sm"
                className="gap-2 bg-white text-slate-900 hover:bg-slate-100 border border-slate-300 dark:bg-white dark:text-slate-900 shadow-xs font-medium text-xs h-9"
              >
                <GoogleIcon className="h-4 w-4 shrink-0" />
                Sign in with Google
              </Button>

              <Button
                onClick={handleQuickConnect}
                disabled={connecting}
                variant="outline"
                size="sm"
                className="gap-2 text-xs h-9"
              >
                {connecting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Connecting…
                  </>
                ) : (
                  <>
                    <GoogleDriveIcon className="h-3.5 w-3.5 shrink-0" />
                    Quick Connect
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 space-y-3 py-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search Drive files…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 text-xs h-9"
              />
            </div>

            <div className="flex-1 overflow-y-auto max-h-[300px] border rounded-lg divide-y divide-border bg-card">
              {filteredFiles.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No matching files found in your Google Drive.
                </div>
              ) : (
                filteredFiles.map((file) => {
                  const isSelected = selectedFile?.id === file.id;
                  return (
                    <div
                      key={file.id}
                      onClick={() => setSelectedFile(file)}
                      className={`flex items-center justify-between p-3 cursor-pointer transition-colors text-xs ${
                        isSelected
                          ? "bg-primary/10 border-l-4 border-l-primary"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        {getFileIcon(file.mime_type)}
                        <div className="truncate">
                          <p className="font-medium text-foreground truncate">{file.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {file.web_view_link && (
                          <a
                            href={file.web_view_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted"
                            title="Preview in Google Drive"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <div
                          className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {selectedFile && (
              <div className="rounded bg-muted/40 p-2.5 text-[11px] text-muted-foreground flex items-center justify-between">
                <span className="truncate">
                  Selected: <strong className="text-foreground">{selectedFile.name}</strong>
                </span>
                <span className="shrink-0 font-mono">{formatBytes(selectedFile.size)}</span>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0 mt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={attaching}>
            Cancel
          </Button>
          {driveConnected && (
            <Button
              size="sm"
              onClick={handleAttach}
              disabled={attaching || !selectedFile}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {attaching ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Attaching…
                </>
              ) : (
                "Attach to Document"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
