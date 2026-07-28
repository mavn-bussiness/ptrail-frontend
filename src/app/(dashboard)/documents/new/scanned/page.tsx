"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Upload, Camera, X, Paperclip } from "lucide-react";
import {
  createScannedDocument, addAttachment, getDepartments,
  type DepartmentWithMeta,
} from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Camera Capture ───────────────────────────────────────────────────────────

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
      .catch(() => toast.error("Camera access denied."));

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
    setCaptured(canvas.toDataURL("image/jpeg", 0.9));
  }

  function retake() {
    setCaptured(null);
  }

  function addPage() {
    if (!captured) return;
    canvas2File(captured, `page_${pages.length + 1}.jpg`).then((file) => {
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
    if (!pages.length && !captured) { toast.error("Capture at least one page."); return; }
    const finalPages = captured
      ? [...pages]
      : pages;

    if (captured) {
      canvas2File(captured, `page_${pages.length + 1}.jpg`).then((file) => {
        const all = [...finalPages, file];
        // Combine into a single file — use the first page as the attachment
        // (multi-page PDF assembly would require server-side; we upload each page)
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
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between p-4">
        <p className="text-sm font-medium text-white">
          Camera Capture — {pages.length} page{pages.length !== 1 ? "s" : ""} captured
        </p>
        <Button variant="ghost" size="icon" onClick={onClose} className="text-white hover:text-white">
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        {captured ? (
          <img src={captured} alt="Captured" className="h-full w-full object-contain" />
        ) : (
          <video ref={videoRef} autoPlay playsInline className="h-full w-full object-contain" />
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="flex gap-3 p-4">
        {captured ? (
          <>
            <Button variant="outline" className="flex-1" onClick={retake}>Retake</Button>
            <Button variant="outline" className="flex-1" onClick={addPage}>Add Page</Button>
            <Button className="flex-1" onClick={done}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            {pages.length > 0 && (
              <Button variant="outline" className="flex-1" onClick={done}>
                Done ({pages.length})
              </Button>
            )}
            <Button className="flex-1" onClick={capture}>
              <Camera className="mr-2 h-4 w-4" /> Capture
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface ScannedForm {
  subject: string;
  department_id: string | null;
  originating_organisation: string;
  original_document_date: string;
  original_reference_no: string;
}

const emptyForm: ScannedForm = {
  subject: "",
  department_id: null,
  originating_organisation: "",
  original_document_date: "",
  original_reference_no: "",
};

export default function ScannedDocumentPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [departments, setDepartments] = useState<DepartmentWithMeta[]>([]);
  const [form, setForm] = useState<ScannedForm>(emptyForm);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
  }, []);

  function set<K extends keyof ScannedForm>(key: K, value: ScannedForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleFiles(files: FileList | null) {
    if (!files) return;
    setAttachments((prev) => [...prev, ...Array.from(files)]);
  }

  async function handleSubmit() {
    if (!form.subject.trim()) { toast.error("Subject is required."); return; }
    if (!form.department_id) { toast.error("Department is required."); return; }
    if (!form.originating_organisation.trim()) { toast.error("Originating organisation is required."); return; }
    if (!form.original_document_date) { toast.error("Original document date is required."); return; }
    if (!attachments.length) { toast.error("At least one scanned file is required."); return; }

    setSubmitting(true);
    try {
      const doc = await createScannedDocument({
        subject: form.subject.trim(),
        department_id: Number(form.department_id),
        originating_organisation: form.originating_organisation.trim(),
        original_document_date: form.original_document_date,
        original_reference_no: form.original_reference_no.trim() || undefined,
      });

      // Upload all scanned files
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

      toast.success(`Document ingested. Reference: ${doc.reference_no}`);
      router.push(`/documents/${doc.id}`);
    } catch {
      toast.error("Failed to create document. Please try again.");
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

      <div className="space-y-6 max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/documents/new">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-semibold">Scanned / External Document</h1>
            <p className="text-sm text-muted-foreground">
              Ingest a hard copy document received from an external source.
            </p>
          </div>
        </div>

        {/* Metadata form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Document Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Subject / Title <span className="text-destructive">*</span></Label>
              <Input
                value={form.subject}
                onChange={(e) => set("subject", e.target.value)}
                placeholder="e.g. Supplier Invoice — Medical Supplies"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Originating Organisation <span className="text-destructive">*</span></Label>
                <Input
                  value={form.originating_organisation}
                  onChange={(e) => set("originating_organisation", e.target.value)}
                  placeholder="e.g. Ministry of Health"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Original Reference No. <span className="text-muted-foreground">(optional)</span></Label>
                <Input
                  value={form.original_reference_no}
                  onChange={(e) => set("original_reference_no", e.target.value)}
                  placeholder="e.g. MOH/2024/001"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Original Document Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={form.original_document_date}
                  onChange={(e) => set("original_document_date", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Addressed to Department <span className="text-destructive">*</span></Label>
                <Select
                  value={form.department_id ?? ""}
                  onValueChange={(v) => set("department_id", v ?? null)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select department…" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Scan / Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Paperclip className="h-4 w-4" />
              Scanned Files <span className="text-destructive">*</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="application/pdf,image/jpeg,image/png"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload File
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setShowCamera(true)}
              >
                <Camera className="mr-2 h-4 w-4" />
                Camera Capture
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Accepted: PDF, JPEG, PNG. Upload pre-scanned files or use camera capture.
            </p>

            {attachments.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {attachments.map((file, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs rounded-md border px-3 py-2">
                    <Paperclip className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="flex-1 truncate font-medium">{file.name}</span>
                    <span className="text-muted-foreground shrink-0">
                      {(file.size / 1024).toFixed(0)} KB
                    </span>
                    <button
                      onClick={() => setAttachments((a) => a.filter((_, j) => j !== i))}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Separator />

        <div className="flex justify-end gap-3">
          <Link href="/documents/new">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting…" : "Submit Document"}
          </Button>
        </div>
      </div>
    </>
  );
}
