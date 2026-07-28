"use client";

import { useEffect, useState, useRef } from "react";
import { getOrgSettings, updateOrgSettings, getStarterTemplates, importStarterTemplate, type OrgSettings } from "@/lib/endpoints";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useOrgBranding } from "@/components/layout/org-theme-provider";

type SettingsForm = Omit<OrgSettings, "has_logo" | "is_configured">;

function hexToOklch(hex: string): string | null {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return null;
  const r = parseInt(m[1].slice(0, 2), 16) / 255;
  const g = parseInt(m[1].slice(2, 4), 16) / 255;
  const b = parseInt(m[1].slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lr = lin(r), lg = lin(g), lb = lin(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m2 = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(l), m_ = Math.cbrt(m2), s_ = Math.cbrt(s);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bv = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(a * a + bv * bv);
  const H = (Math.atan2(bv, a) * 180) / Math.PI;
  return `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${((H % 360) + 360) % 360 | 0})`;
}

function applyPrimaryColour(hex: string) {
  const oklch = hexToOklch(hex);
  if (!oklch) return;
  const root = document.documentElement;
  root.style.setProperty("--primary", oklch);
  root.style.setProperty("--sidebar-primary", oklch);
  root.style.setProperty("--ring", oklch);
}

export default function SettingsPage() {
  const { refresh } = useOrgBranding();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasLogo, setHasLogo] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [templates, setTemplates] = useState<Record<string, string>>({});
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [clearExisting, setClearExisting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [form, setForm] = useState<SettingsForm>({
    name: "",
    short_name: "",
    tagline: "",
    timezone: "",
    country: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    primary_colour: "",
    document_ref_prefix: "",
    max_attachment_size_mb: null,
  });

  useEffect(() => {
    getOrgSettings()
      .then((s) => {
        setHasLogo(s.has_logo);
        setForm({
          name: s.name ?? "",
          short_name: s.short_name ?? "",
          tagline: s.tagline ?? "",
          timezone: s.timezone ?? "",
          country: s.country ?? "",
          address: s.address ?? "",
          phone: s.phone ?? "",
          email: s.email ?? "",
          website: s.website ?? "",
          primary_colour: s.primary_colour ?? "",
          document_ref_prefix: s.document_ref_prefix ?? "",
          max_attachment_size_mb: s.max_attachment_size_mb ?? null,
        });
      })
      .catch(() => toast.error("Failed to load settings."))
      .finally(() => setLoading(false));

    getStarterTemplates()
      .then(setTemplates)
      .catch(() => {});
  }, []);

  async function handleImport() {
    if (!selectedTemplate) { toast.error("Select a template first."); return; }
    if (!confirm(`Import "${templates[selectedTemplate]}" starter template?${clearExisting ? " This will clear existing roles, departments and org levels." : ""}`)) return;
    setImporting(true);
    try {
      const res = await importStarterTemplate(selectedTemplate, clearExisting);
      toast.success(res.message);
      setSelectedTemplate("");
    } catch { toast.error("Import failed. Cannot clear data when multiple users exist."); }
    finally { setImporting(false); }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      await api.post("/admin/settings/logo", fd);
      setHasLogo(true);
      refresh();
      setTimeout(() => refresh(), 500);
      toast.success("Logo updated.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Logo upload failed.";
      toast.error(message);
    }
    finally { setLogoUploading(false); e.target.value = ""; }
  }

  function set(key: keyof SettingsForm, value: string | number | null) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await updateOrgSettings({
        ...form,
        short_name: form.short_name || undefined,
        tagline: form.tagline || undefined,
        country: form.country || undefined,
        address: form.address || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        website: form.website || undefined,
        primary_colour: form.primary_colour || undefined,
        document_ref_prefix: form.document_ref_prefix || undefined,
      });
      // Live-apply brand colour without reload
      if (updated.primary_colour) {
        applyPrimaryColour(updated.primary_colour);
      }
      refresh();
      toast.success("Settings saved.");
    } catch {
      toast.error("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 max-w-2xl">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Organisation Settings</h1>
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>

      {/* Logo */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Organisation Logo</CardTitle></CardHeader>
        <CardContent className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-md border flex items-center justify-center bg-muted text-xs text-muted-foreground">
            {hasLogo ? "Logo set" : "No logo"}
          </div>
          <div className="space-y-1">
            <input ref={logoInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleLogoUpload} />
            <Button size="sm" variant="outline" onClick={() => logoInputRef.current?.click()} disabled={logoUploading}>
              {logoUploading ? "Uploading…" : "Upload Logo"}
            </Button>
            <p className="text-xs text-muted-foreground">PNG or JPG, max 2 MB</p>
          </div>
        </CardContent>
      </Card>

      {/* Organisation Identity */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Identity</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2">
              <Label>Organisation Name</Label>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Short Name</Label>
              <Input value={form.short_name ?? ""} onChange={(e) => set("short_name", e.target.value)} placeholder="e.g. MOH" />
            </div>
            <div className="space-y-1.5">
              <Label>Tagline</Label>
              <Input value={form.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Contact</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Website</Label>
              <Input value={form.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="https://" />
            </div>
            <div className="space-y-1.5">
              <Label>Country</Label>
              <Input value={form.country ?? ""} onChange={(e) => set("country", e.target.value)} />
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>Address</Label>
              <Input value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System */}
      <Card>
        <CardHeader><CardTitle className="text-sm">System</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} placeholder="e.g. Africa/Nairobi" />
            </div>
            <div className="space-y-1.5">
              <Label>Document Ref Prefix</Label>
              <Input
                value={form.document_ref_prefix ?? ""}
                onChange={(e) => set("document_ref_prefix", e.target.value.toUpperCase())}
                className="uppercase font-mono"
                maxLength={10}
                placeholder="e.g. DOC"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Max Attachment Size (MB)</Label>
              <Input
                type="number" min={1} max={500}
                value={form.max_attachment_size_mb ?? ""}
                onChange={(e) => set("max_attachment_size_mb", e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Primary Colour</Label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={form.primary_colour || "#000000"}
                  onChange={(e) => set("primary_colour", e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-input bg-transparent p-0.5"
                />
                <Input
                  value={form.primary_colour ?? ""}
                  onChange={(e) => set("primary_colour", e.target.value)}
                  className="font-mono"
                  placeholder="#000000"
                  maxLength={7}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Starter Template Import */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Import Starter Template</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Pre-load org levels, roles, and departments for a sector. Existing data is preserved unless you enable "Clear existing".
          </p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(templates).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedTemplate(key)}
                className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                  selectedTemplate === key ? "border-primary bg-primary/5 font-medium" : "hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={clearExisting}
              onChange={(e) => setClearExisting(e.target.checked)}
            />
            Clear existing roles, departments &amp; org levels before import
            <span className="text-destructive">(irreversible if only 1 user)</span>
          </label>
          <Button
            size="sm"
            variant="outline"
            onClick={handleImport}
            disabled={importing || !selectedTemplate}
          >
            {importing ? "Importing…" : "Import Template"}
          </Button>
        </CardContent>
      </Card>

      <Separator />
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
