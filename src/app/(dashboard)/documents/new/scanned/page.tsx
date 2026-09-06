"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  Camera,
  X,
  Paperclip,
  Mail,
  FileText,
  Building2,
  Calendar,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AtSign,
  Layers,
  Clock,
  ArrowRight,
} from "lucide-react";
import {
  createScannedDocument,
  addAttachment,
  getDepartments,
  type DepartmentWithMeta,
} from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ScannedMailIllustration } from "@/components/illustrations";

// ─── Camera Capture Overlay ───────────────────────────────────────────────────

function CameraCapture({
  onCapture,
  onClose,
}: {
  onCapture: (file: File) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [pages, setPages] = useState<File[]>([]);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => toast.error("Camera access denied or unavailable."));

    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    setCaptured(canvas.toDataURL("image/jpeg", 0.92));
  }

  function retake() {
    setCaptured(null);
  }

  function addPage() {
    if (!captured) return;
    canvas2File(captured, `scanned_page_${pages.length + 1}.jpg`).then((file) => {
      setPages((p) => [...p, file]);
      setCaptured(null);
    });
  }

  function canvas2File(dataUrl: string, name: string): Promise<File> {
    return fetch(dataUrl)
      .then((r) => r.blob())
      .then((blob) => new File([blob], name, { type: "image/jpeg" }));
  }

  function done() {
    if (!pages.length && !captured) {
      toast.error("Capture at least one page.");
      return;
    }
    const finalPages = captured ? [...pages] : pages;

    if (captured) {
      canvas2File(captured, `scanned_page_${pages.length + 1}.jpg`).then((file) => {
        const all = [...finalPages, file];
        all.forEach((f) => onCapture(f));
        stream?.getTracks().forEach((t) => t.stop());
        onClose();
      });
    } else {
      pages.forEach((f) => onCapture(f));
      stream?.getTracks().forEach((t) => t.stop());
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div>
          <p className="text-sm font-bold text-white flex items-center gap-2">
            <Camera className="h-4 w-4 text-primary" />
            <span>Document Camera Scanner</span>
          </p>
          <p className="text-xs text-white/60">
            {pages.length} page{pages.length !== 1 ? "s" : ""} digitized
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-white hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="relative flex-1 overflow-hidden flex items-center justify-center p-4">
        {captured ? (
          <img
            src={captured}
            alt="Captured Document"
            className="max-h-full max-w-full object-contain rounded-lg border border-white/20 shadow-2xl"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="max-h-full max-w-full object-contain rounded-lg border border-white/20 shadow-2xl"
          />
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="flex gap-3 p-4 border-t border-white/10 bg-black/40">
        {captured ? (
          <>
            <Button variant="outline" className="flex-1" onClick={retake}>
              Retake
            </Button>
            <Button variant="outline" className="flex-1" onClick={addPage}>
              + Add Page
            </Button>
            <Button className="flex-1 font-bold" onClick={done}>
              Use Pages ({pages.length + 1})
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            {pages.length > 0 && (
              <Button variant="outline" className="flex-1 font-semibold" onClick={done}>
                Done ({pages.length})
              </Button>
            )}
            <Button className="flex-1 font-bold gap-2" onClick={capture}>
              <Camera className="h-4 w-4" />
              <span>Capture Page</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Scanned / External Email Form Types ─────────────────────────────────────

type IngestionChannel = "paper" | "email";

interface ScannedForm {
  channel: IngestionChannel;
  subject: string;
  department_id: string | null;
  originating_organisation: string;
  sender_email: string;
  original_document_date: string;
  original_reference_no: string;
  priority: "urgent" | "high" | "normal";
  classification: string;
  email_body: string;
}

const emptyForm: ScannedForm = {
  channel: "paper",
  subject: "",
  department_id: null,
  originating_organisation: "",
  sender_email: "",
  original_document_date: new Date().toISOString().split("T")[0],
  original_reference_no: "",
  priority: "normal",
  classification: "correspondence",
  email_body: "",
};

export default function ScannedDocumentPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [departments, setDepartments] = useState<DepartmentWithMeta[]>([]);
  const [form, setForm] = useState<ScannedForm>(emptyForm);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
  }, []);

  function set<K extends keyof ScannedForm>(key: K, value: ScannedForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleFiles(files: FileList | File[] | null) {
    if (!files) return;
    setAttachments((prev) => [...prev, ...Array.from(files)]);
  }

  const selectedDepartment = useMemo(() => {
    return departments.find((d) => String(d.id) === form.department_id);
  }, [departments, form.department_id]);

  async function handleSubmit() {
    if (!form.subject.trim()) {
      toast.error("Subject or Document Title is required.");
      return;
    }
    if (!form.department_id) {
      toast.error("Please assign an Addressed Department.");
      return;
    }
    if (!form.originating_organisation.trim()) {
      toast.error(
        form.channel === "email"
          ? "Sender Name / Email is required."
          : "Originating Organisation is required."
      );
      return;
    }
    if (!form.original_document_date) {
      toast.error("Document / Receipt date is required.");
      return;
    }
    if (!attachments.length && !form.email_body.trim()) {
      toast.error("Please upload at least one file or provide the message body.");
      return;
    }

    setSubmitting(true);
    try {
      // Build sender descriptor
      const senderDesc =
        form.channel === "email" && form.sender_email.trim()
          ? `${form.originating_organisation.trim()} <${form.sender_email.trim()}>`
          : form.originating_organisation.trim();

      // Build subject with channel prefix if email
      const docSubject =
        form.channel === "email" && !form.subject.toLowerCase().startsWith("[email]")
          ? `[EMAIL] ${form.subject.trim()}`
          : form.subject.trim();

      const doc = await createScannedDocument({
        subject: docSubject,
        department_id: Number(form.department_id),
        originating_organisation: senderDesc,
        original_document_date: form.original_document_date,
        original_reference_no:
          form.original_reference_no.trim() ||
          `${form.channel === "email" ? "EML" : "SCAN"}-${Date.now().toString().slice(-6)}`,
      });

      // Upload all attached files
      for (const file of attachments) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("source", "scan");
        try {
          await addAttachment(doc.id, fd);
        } catch {
          toast.error(`Failed to upload ${file.name}.`);
        }
      }

      toast.success(`Document ingested into workflow! Ref: ${doc.reference_no}`);
      // Route immediately into the unified Document Workflow with the new document open in drawer
      router.push(`/documents?doc=${doc.id}`);
    } catch {
      toast.error("Failed to ingest document. Please verify your inputs and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {showCamera && (
        <CameraCapture
          onCapture={(file) => setAttachments((a) => [...a, file])}
          onClose={() => setShowCamera(false)}
        />
      )}

      <div className="space-y-6 max-w-5xl mx-auto pb-10">
        {/* ═══ Header Strip with Back Link & Title ════════════════════════════ */}
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Link href="/documents">
              <Button
                variant="ghost"
                size="icon"
                className="h-8.5 w-8.5 rounded-lg border border-border"
                title="Back to Document Registry"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Intake &amp; Ingestion Studio
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                  SCAN &amp; EMAIL
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                External Scanned Mail &amp; Email Ingestion
              </h1>
            </div>
          </div>

          {/* Live Ingestion Indicator */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-muted/20 text-xs font-mono">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span className="text-muted-foreground">Archival Reference:</span>
            <span className="font-bold text-foreground">
              {form.channel === "email" ? "EML-2026-XXXX" : "SCAN-2026-XXXX"}
            </span>
          </div>
        </div>

        {/* ═══ Channel Selector Tabs (Physical Scan vs. Official Email) ════════ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-1.5 rounded-xl border border-border bg-muted/30">
          <button
            type="button"
            onClick={() => set("channel", "paper")}
            className={`flex items-center justify-center gap-2.5 p-3 rounded-lg text-xs font-bold transition-all ${
              form.channel === "paper"
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="h-4 w-4 text-primary" />
            <span>Physical Mail &amp; Hardcopy Paper Scan</span>
          </button>

          <button
            type="button"
            onClick={() => set("channel", "email")}
            className={`flex items-center justify-center gap-2.5 p-3 rounded-lg text-xs font-bold transition-all ${
              form.channel === "email"
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Mail className="h-4 w-4 text-sky-500" />
            <span>Incoming Official Email Dispatch</span>
          </button>
        </div>

        {/* ═══ Main 2-Column Ingestion Workspace ══════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: Metadata & Classification Form (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Metadata Card */}
            <Card className="shadow-2xs border-border">
              <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  {form.channel === "email" ? (
                    <Mail className="h-4 w-4 text-sky-500" />
                  ) : (
                    <Building2 className="h-4 w-4 text-primary" />
                  )}
                  <span>
                    {form.channel === "email"
                      ? "Email Dispatch Coordinates"
                      : "Document Coordinates & Origin"}
                  </span>
                </CardTitle>
                <CardDescription className="text-xs">
                  {form.channel === "email"
                    ? "Log electronic correspondence received from external partners or ministries."
                    : "Register physical correspondence received at registry or courier intake."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {/* Subject / Title */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">
                    {form.channel === "email" ? "Email Subject Line" : "Subject / Letter Title"}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={form.subject}
                    onChange={(e) => set("subject", e.target.value)}
                    placeholder={
                      form.channel === "email"
                        ? "e.g. FWD: Urgent Laboratory Consumables Requisition — Q3"
                        : "e.g. Notice of Annual Clinical Audit & Compliance Guidelines"
                    }
                    className="text-sm"
                  />
                </div>

                {/* Sender & Originating Organization */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">
                      {form.channel === "email" ? "Sender Name / Entity" : "Originating Entity"}{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={form.originating_organisation}
                      onChange={(e) => set("originating_organisation", e.target.value)}
                      placeholder={
                        form.channel === "email"
                          ? "e.g. Siemens Healthineers Ltd"
                          : "e.g. Ministry of Health"
                      }
                      className="text-sm"
                    />
                  </div>

                  {form.channel === "email" ? (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                        <AtSign className="h-3 w-3 text-muted-foreground" />
                        <span>Sender Email Address</span>
                      </Label>
                      <Input
                        type="email"
                        value={form.sender_email}
                        onChange={(e) => set("sender_email", e.target.value)}
                        placeholder="contracts@partner.org"
                        className="text-sm"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-foreground">
                        External Ref / Dispatch No.
                      </Label>
                      <Input
                        value={form.original_reference_no}
                        onChange={(e) => set("original_reference_no", e.target.value)}
                        placeholder="e.g. MOH/SEC/2026/014"
                        className="text-sm font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Dates & Addressed Department */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      <span>
                        {form.channel === "email" ? "Date Received" : "Original Document Date"}{" "}
                        <span className="text-destructive">*</span>
                      </span>
                    </Label>
                    <Input
                      type="date"
                      value={form.original_document_date}
                      onChange={(e) => set("original_document_date", e.target.value)}
                      className="text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">
                      Addressed To Department <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={form.department_id ?? ""}
                      onValueChange={(v) => set("department_id", v ?? null)}
                    >
                      <SelectTrigger className="w-full text-sm">
                        <SelectValue placeholder="Select target department…" />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Priority & Classification */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-muted-foreground" />
                      <span>Urgency Priority</span>
                    </Label>
                    <div className="flex items-center gap-2 pt-1">
                      {(["normal", "high", "urgent"] as const).map((p) => {
                        const isSel = form.priority === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => set("priority", p)}
                            className={`flex-1 py-1.5 rounded-lg border text-xs font-bold capitalize transition-all ${
                              isSel
                                ? p === "urgent"
                                  ? "bg-red-500/15 border-red-500 text-red-600 dark:text-red-400 shadow-2xs"
                                  : p === "high"
                                  ? "bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400 shadow-2xs"
                                  : "bg-primary/10 border-primary text-primary shadow-2xs"
                                : "border-border text-muted-foreground hover:bg-muted/40"
                            }`}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">
                      Document Category
                    </Label>
                    <Select
                      value={form.classification}
                      onValueChange={(v) => set("classification", v ?? "correspondence")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="correspondence">Official Correspondence / Memo</SelectItem>
                        <SelectItem value="invoice">Supplier / Vendor Invoice</SelectItem>
                        <SelectItem value="contract">Commercial / Service Contract</SelectItem>
                        <SelectItem value="regulatory">Regulatory / Ministerial Circular</SelectItem>
                        <SelectItem value="clinical">Clinical / Incident Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Email Body / Accompanying Message */}
                {form.channel === "email" && (
                  <div className="space-y-1.5 pt-1">
                    <Label className="text-xs font-bold text-foreground">
                      Email Message Body / Notes
                    </Label>
                    <textarea
                      rows={4}
                      value={form.email_body}
                      onChange={(e) => set("email_body", e.target.value)}
                      placeholder="Paste the email message text or notes regarding this electronic dispatch…"
                      className="w-full rounded-md border border-input bg-background p-2.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Workflow Routing Preview */}
            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-foreground">Automated Workflow Routing</h4>
                <p className="text-muted-foreground leading-relaxed">
                  Upon submission, this document will be registered as an official intake record in{" "}
                  <strong className="text-foreground">
                    {selectedDepartment?.name || "the selected department"}
                  </strong>{" "}
                  and queued for biometric verification and triage.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: File Attachments & Optical Scanner (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="shadow-2xs border-border">
              <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Paperclip className="h-4 w-4 text-primary" />
                    <span>Attached Evidence &amp; Scans</span>
                  </CardTitle>
                  <span className="text-xs font-mono font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded">
                    {attachments.length} Files
                  </span>
                </div>
                <CardDescription className="text-xs">
                  Attach scanned physical papers, electronic PDF notices, or email exhibits.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {/* Actions: Upload & Camera */}
                <div className="grid grid-cols-2 gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="application/pdf,image/jpeg,image/png,image/tiff,.eml,.msg"
                    className="hidden"
                    onChange={(e) => handleFiles(e.target.files)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs font-semibold"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Files</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs font-semibold"
                    onClick={() => setShowCamera(true)}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Camera Scan</span>
                  </Button>
                </div>

                {/* Drag and Drop Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`p-6 border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                    dragOver
                      ? "border-primary bg-primary/10 shadow-xs"
                      : "border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/40"
                  }`}
                >
                  <ScannedMailIllustration size={110} className="mb-2" />
                  <p className="text-xs font-bold text-foreground">
                    Drop files here or click to browse
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Supports PDF, JPG, PNG, TIFF, EML, MSG (up to 25 MB each)
                  </p>
                </div>

                {/* Attachment Chip List */}
                {attachments.length > 0 && (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto pt-1">
                    {attachments.map((file, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg border border-border bg-card text-xs shadow-2xs group"
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <Paperclip className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="truncate font-medium text-foreground">
                            {file.name}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                            {(file.size / 1024).toFixed(0)} KB
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAttachments((prev) => prev.filter((_, j) => j !== idx));
                          }}
                          className="text-muted-foreground hover:text-destructive p-1 transition-colors"
                          title="Remove file"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Ingestion Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Link href="/documents">
                <Button variant="outline" size="sm" className="text-xs font-semibold">
                  Cancel
                </Button>
              </Link>
              <Button
                onClick={handleSubmit}
                disabled={submitting}
                className="gap-2 text-xs font-bold shadow-xs px-5"
              >
                {submitting ? (
                  <span>Ingesting Document…</span>
                ) : (
                  <>
                    <span>Submit &amp; Route to Workflow</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
