"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Mail,
  HardDrive,
  Cloud,
  CheckCircle2,
  XCircle,
  Link2,
  Unlink,
  RefreshCw,
  ExternalLink,
  Eye,
  FileText,
  FileSpreadsheet,
  FileCode,
  Inbox,
  Clock,
  User,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import {
  getUserIntegrations,
  connectIntegration,
  disconnectIntegration,
  getEmailMessages,
  getDriveFiles,
} from "@/lib/endpoints";
import {
  GoogleDriveIcon,
  GmailIcon,
  OutlookIcon,
  OneDriveIcon,
  GoogleIcon,
} from "@/components/illustrations";
import type {
  UserIntegration,
  IntegrationProvider,
  EmailMessageItem,
  DriveFileItem,
} from "@/types";

interface ProviderConfig {
  id: IntegrationProvider;
  name: string;
  category: "email" | "storage";
  description: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  color: string;
  badge: string;
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: "google_drive",
    name: "Google Drive",
    category: "storage",
    description: "Link cloud documents, spreadsheets, and PDFs directly to PTrail workflows without manual re-uploading.",
    icon: GoogleDriveIcon,
    color: "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400",
    badge: "Cloud Storage",
  },
  {
    id: "gmail",
    name: "Gmail / Google Workspace",
    category: "email",
    description: "Connect your hospital Gmail account for workflow notifications, daily digest dispatch, and inbox review.",
    icon: GmailIcon,
    color: "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400",
    badge: "Hospital Email",
  },
  {
    id: "outlook",
    name: "Microsoft Outlook / 365",
    category: "email",
    description: "Synchronize institutional correspondence and incoming vendor proposals directly with PTrail.",
    icon: OutlookIcon,
    color: "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400",
    badge: "Enterprise Email",
  },
  {
    id: "onedrive",
    name: "Microsoft OneDrive",
    category: "storage",
    description: "Attach clinical guidelines, departmental budgets, and executive directives from your OneDrive folders.",
    icon: OneDriveIcon,
    color: "bg-sky-500/10 border-sky-500/20 text-sky-600 dark:text-sky-400",
    badge: "Cloud Storage",
  },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "426743223291-oe3eap4ssgdttb65dv4vg5qcisoq14g6.apps.googleusercontent.com";

function getGoogleAuthUrl(provider: "google_drive" | "gmail"): string {
  const redirectUri =
    typeof window !== "undefined"
      ? `${window.location.origin}/integrations`
      : "http://localhost:3000/integrations";

  const scope =
    provider === "google_drive"
      ? "https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile"
      : "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile";

  return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
    GOOGLE_CLIENT_ID
  )}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=token&scope=${encodeURIComponent(
    scope
  )}&state=${encodeURIComponent(provider)}&include_granted_scopes=true`;
}

export default function IntegrationsPage() {
  const { user } = useAuth();
  const [integrations, setIntegrations] = useState<UserIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  // Connect Dialog State
  const [connectModalProvider, setConnectModalProvider] = useState<ProviderConfig | null>(null);
  const [connectEmail, setConnectEmail] = useState("");
  const [connectName, setConnectName] = useState("");

  // Preview Messages Modal
  const [previewProvider, setPreviewProvider] = useState<string | null>(null);
  const [messages, setMessages] = useState<EmailMessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  // Browse Files Modal
  const [filesProvider, setFilesProvider] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);

  const loadIntegrations = useCallback(async () => {
    try {
      const data = await getUserIntegrations();
      setIntegrations(data);
    } catch {
      toast.error("Failed to load integrations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIntegrations();

    // Check for Google OAuth hash token callback
    if (typeof window !== "undefined" && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get("access_token");
      const stateProvider = (hashParams.get("state") || "google_drive") as IntegrationProvider;

      if (accessToken) {
        window.history.replaceState(null, "", window.location.pathname);
        toast.info("Connecting with Google OAuth credentials…");
        setActionInProgress(stateProvider);

        connectIntegration(stateProvider, {
          access_token: accessToken,
        })
          .then(() => {
            toast.success("Successfully connected Google account!");
            loadIntegrations();
          })
          .catch((err: any) => {
            toast.error(err?.response?.data?.message || "Failed to complete Google connection.");
          })
          .finally(() => {
            setActionInProgress(null);
          });
      }
    }
  }, [loadIntegrations]);

  const getIntegration = (provider: IntegrationProvider) =>
    integrations.find((i) => i.provider === provider);

  function openConnectModal(prov: ProviderConfig) {
    setConnectModalProvider(prov);
    setConnectEmail(user?.email || "");
    setConnectName(user?.name || "");
  }

  async function handleConfirmConnect() {
    if (!connectModalProvider) return;
    const provider = connectModalProvider.id;
    setActionInProgress(provider);
    try {
      await connectIntegration(provider, {
        account_email: connectEmail || user?.email,
        display_name: connectName || user?.name,
      });
      toast.success(`${connectModalProvider.name} connected successfully.`);
      setConnectModalProvider(null);
      await loadIntegrations();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to connect integration.");
    } finally {
      setActionInProgress(null);
    }
  }

  async function handleDisconnect(prov: ProviderConfig) {
    if (!confirm(`Are you sure you want to disconnect ${prov.name}?`)) return;
    setActionInProgress(prov.id);
    try {
      await disconnectIntegration(prov.id);
      toast.success(`${prov.name} disconnected.`);
      await loadIntegrations();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to disconnect integration.");
    } finally {
      setActionInProgress(null);
    }
  }

  async function handleViewInbox(providerId: string) {
    setPreviewProvider(providerId);
    setMessagesLoading(true);
    try {
      const res = await getEmailMessages(providerId);
      setMessages(res.items);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not retrieve messages.");
      setPreviewProvider(null);
    } finally {
      setMessagesLoading(false);
    }
  }

  async function handleViewFiles(providerId: string) {
    setFilesProvider(providerId);
    setFilesLoading(true);
    try {
      const res = await getDriveFiles(providerId);
      setDriveFiles(res.items);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not retrieve drive files.");
      setFilesProvider(null);
    } finally {
      setFilesLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Link2 className="h-6 w-6 text-primary" />
            Connected Integrations & Cloud Services
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Connect your hospital Google Workspace or Microsoft 365 accounts to attach cloud files and streamline workflow communications.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadIntegrations}
          disabled={loading}
          className="self-start sm:self-auto text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Status
        </Button>
      </div>

      {/* Grid of Providers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PROVIDERS.map((prov) => {
          const integ = getIntegration(prov.id);
          const isConnected = !!integ && integ.status === "connected";
          const isBusy = actionInProgress === prov.id;
          const Icon = prov.icon;

          return (
            <Card key={prov.id} className="flex flex-col justify-between overflow-hidden border">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border bg-muted/40 dark:bg-white/5 shadow-xs shrink-0">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-semibold">{prov.name}</CardTitle>
                      <span className="text-[11px] text-muted-foreground font-medium">{prov.badge}</span>
                    </div>
                  </div>

                  <Badge
                    variant={isConnected ? "default" : "secondary"}
                    className={`text-xs gap-1 py-0.5 ${
                      isConnected
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/20"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isConnected ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        Connected
                      </>
                    ) : (
                      "Not Connected"
                    )}
                  </Badge>
                </div>

                <CardDescription className="text-xs mt-2 leading-relaxed">
                  {prov.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="py-2">
                {isConnected ? (
                  <div className="rounded-md bg-muted/40 p-3 border space-y-1 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                      <span>Connected Account:</span>
                      <span className="font-mono text-foreground font-medium">
                        {integ?.account_email || user?.email}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                      <span>Connected On:</span>
                      <span>{integ?.created_at ? new Date(integ.created_at).toLocaleDateString() : "Active"}</span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md bg-muted/20 border border-dashed p-3 text-xs text-muted-foreground">
                    Connect this integration to enable automatic file attachments and direct sync.
                  </div>
                )}
              </CardContent>

              <CardFooter className="pt-3 border-t bg-card/50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isConnected && prov.category === "email" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewInbox(prov.id)}
                      className="text-xs h-8"
                    >
                      <Inbox className="h-3.5 w-3.5 mr-1 text-primary" />
                      View Inbox
                    </Button>
                  )}

                  {isConnected && prov.category === "storage" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewFiles(prov.id)}
                      className="text-xs h-8"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                      Browse Files
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {isConnected ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDisconnect(prov)}
                      disabled={isBusy}
                      className="text-xs h-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      {isBusy ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Unlink className="h-3.5 w-3.5 mr-1" />}
                      Disconnect
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => openConnectModal(prov)}
                      disabled={isBusy}
                      className="text-xs h-8"
                    >
                      {isBusy ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Link2 className="h-3.5 w-3.5 mr-1" />}
                      Connect
                    </Button>
                  )}
                </div>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Connect Modal */}
      <Dialog
        open={!!connectModalProvider}
        onOpenChange={(v) => !v && setConnectModalProvider(null)}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base font-semibold">
              {connectModalProvider && (
                <connectModalProvider.icon className="h-5 w-5 shrink-0" />
              )}
              Connect {connectModalProvider?.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Authorize PTrail to connect with your {connectModalProvider?.name} account to access files or emails.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {connectModalProvider &&
              (connectModalProvider.id === "google_drive" ||
                connectModalProvider.id === "gmail") && (
                <div className="space-y-2 pb-1">
                  <Button
                    type="button"
                    onClick={() => {
                      const url = getGoogleAuthUrl(
                        connectModalProvider.id as "google_drive" | "gmail"
                      );
                      window.location.href = url;
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-white text-slate-900 hover:bg-slate-100 border border-slate-300 dark:bg-white dark:text-slate-900 shadow-xs font-medium text-xs h-9"
                  >
                    <GoogleIcon className="h-4 w-4 shrink-0" />
                    Authorize with Google
                  </Button>
                  <p className="text-[10px] text-muted-foreground text-center">
                    Requires <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">http://localhost:3000/integrations</code> registered in Google Cloud Console.
                  </p>

                  <div className="relative flex items-center justify-center text-[10px] uppercase text-muted-foreground my-2">
                    <span className="bg-background px-2 z-10 font-semibold tracking-wider">
                      or connect with email
                    </span>
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border" />
                    </div>
                  </div>
                </div>
              )}

            <div className="space-y-1.5">
              <Label htmlFor="acc-email" className="text-xs font-semibold">
                Account Email
              </Label>
              <Input
                id="acc-email"
                value={connectEmail}
                onChange={(e) => setConnectEmail(e.target.value)}
                placeholder="name@mswnh.go.ug"
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Your hospital or institutional email address.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acc-name" className="text-xs font-semibold">
                Display Name (Optional)
              </Label>
              <Input
                id="acc-name"
                value={connectName}
                onChange={(e) => setConnectName(e.target.value)}
                placeholder={user?.name || "Dr. Jane Doe"}
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConnectModalProvider(null)}
              disabled={!!actionInProgress}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleConfirmConnect}
              disabled={!!actionInProgress}
            >
              {actionInProgress ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Connecting…
                </>
              ) : (
                "Authorize & Connect"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Inbox Preview Dialog */}
      <Dialog open={!!previewProvider} onOpenChange={(v) => !v && setPreviewProvider(null)}>
        <DialogContent className="sm:max-w-[560px] max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base font-semibold">
              {previewProvider === "gmail" ? (
                <GmailIcon className="h-5 w-5 shrink-0" />
              ) : (
                <OutlookIcon className="h-5 w-5 shrink-0" />
              )}
              Connected Inbox Messages ({previewProvider === "gmail" ? "Gmail" : "Outlook"})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Recent workflow correspondence from your connected email account.
            </DialogDescription>
          </DialogHeader>

          {messagesLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Loading messages…
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2.5 py-2 max-h-[400px]">
              {messages.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No recent messages found.
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-lg border p-3 bg-card hover:bg-muted/30 transition-colors text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground truncate">{msg.subject}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {msg.received_at}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      From: <span className="font-medium text-foreground">{msg.from}</span>
                    </div>
                    <p className="text-muted-foreground text-[11px] line-clamp-2 leading-relaxed">
                      {msg.snippet}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPreviewProvider(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cloud Files Browser Dialog */}
      <Dialog open={!!filesProvider} onOpenChange={(v) => !v && setFilesProvider(null)}>
        <DialogContent className="sm:max-w-[560px] max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base font-semibold">
              {filesProvider === "google_drive" ? (
                <GoogleDriveIcon className="h-5 w-5 shrink-0" />
              ) : (
                <OneDriveIcon className="h-5 w-5 shrink-0" />
              )}
              Cloud Files ({filesProvider === "google_drive" ? "Google Drive" : "OneDrive"})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Files available in your cloud drive ready to be linked to documents.
            </DialogDescription>
          </DialogHeader>

          {filesLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Loading drive files…
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-border border rounded-lg max-h-[380px] bg-card">
              {driveFiles.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No files found in drive.
                </div>
              ) : (
                driveFiles.map((file) => (
                  <div
                    key={file.id}
                    className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {file.mime_type.includes("spreadsheet") ? (
                        <FileSpreadsheet className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : file.mime_type.includes("pdf") ? (
                        <FileText className="h-4 w-4 text-red-500 shrink-0" />
                      ) : (
                        <FileCode className="h-4 w-4 text-blue-500 shrink-0" />
                      )}
                      <div className="truncate">
                        <p className="font-medium text-foreground truncate">{file.name}</p>
                        <p className="text-[10px] text-muted-foreground">{formatBytes(file.size)}</p>
                      </div>
                    </div>

                    {file.web_view_link && (
                      <a
                        href={file.web_view_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[11px] text-primary hover:underline shrink-0"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setFilesProvider(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
