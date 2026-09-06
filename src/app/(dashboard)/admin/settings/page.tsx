"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import {
  Building,
  Palette,
  Mail,
  FileText,
  Sparkles,
  Upload,
  Check,
  Globe,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Layers,
  HelpCircle,
  AlertTriangle,
  RotateCcw,
  Sliders,
  Building2,
  Stethoscope,
  Briefcase,
  Landmark,
  ShieldAlert,
} from "lucide-react";
import {
  getOrgSettings,
  updateOrgSettings,
  getStarterTemplates,
  importStarterTemplate,
  type OrgSettings,
} from "@/lib/endpoints";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { useOrgBranding } from "@/components/layout/org-theme-provider";

type SettingsForm = Omit<OrgSettings, "has_logo" | "is_configured">;

type SettingsTab = "general" | "branding" | "contact" | "documents" | "starters";

function hexToOklch(hex: string): string | null {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return null;
  const r = parseInt(m[1].slice(0, 2), 16) / 255;
  const g = parseInt(m[1].slice(2, 4), 16) / 255;
  const b = parseInt(m[1].slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lr = lin(r),
    lg = lin(g),
    lb = lin(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m2 = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(l),
    m_ = Math.cbrt(m2),
    s_ = Math.cbrt(s);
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

const BRAND_PALETTE_SWATCHES = [
  { name: "ClickUp Violet", hex: "#7B68EE", badge: "Default" },
  { name: "Enterprise Cobalt", hex: "#1E40AF", badge: "Corporate" },
  { name: "Emerald Clinical", hex: "#059669", badge: "Healthcare" },
  { name: "Slate Executive", hex: "#334155", badge: "Formal" },
  { name: "Crimson Seal", hex: "#DC2626", badge: "Security" },
  { name: "Royal Amber", hex: "#D97706", badge: "Institutional" },
  { name: "Teal Modern", hex: "#0D9488", badge: "Services" },
  { name: "Deep Indigo", hex: "#4338CA", badge: "Finance" },
];

export default function SettingsPage() {
  const { refresh } = useOrgBranding();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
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
    primary_colour: "#7B68EE",
    document_ref_prefix: "PT-",
    max_attachment_size_mb: 25,
  });

  const [initialForm, setInitialForm] = useState<SettingsForm | null>(null);

  useEffect(() => {
    getOrgSettings()
      .then((s) => {
        setHasLogo(s.has_logo);
        const loaded: SettingsForm = {
          name: s.name ?? "",
          short_name: s.short_name ?? "",
          tagline: s.tagline ?? "",
          timezone: s.timezone ?? "Africa/Kampala",
          country: s.country ?? "",
          address: s.address ?? "",
          phone: s.phone ?? "",
          email: s.email ?? "",
          website: s.website ?? "",
          primary_colour: s.primary_colour || "#7B68EE",
          document_ref_prefix: s.document_ref_prefix || "PT-",
          max_attachment_size_mb: s.max_attachment_size_mb ?? 25,
        };
        setForm(loaded);
        setInitialForm(loaded);
      })
      .catch((err: any) => {
        toast.error(err?.response?.data?.message || "Failed to load organisation settings.");
      })
      .finally(() => setLoading(false));

    getStarterTemplates()
      .then(setTemplates)
      .catch(() => {});
  }, []);

  const hasUnsavedChanges = useMemo(() => {
    if (!initialForm) return false;
    return JSON.stringify(form) !== JSON.stringify(initialForm);
  }, [form, initialForm]);

  async function handleImport() {
    if (!selectedTemplate) {
      toast.error("Please select a sector starter template first.");
      return;
    }
    const templateLabel = templates[selectedTemplate] || selectedTemplate;
    if (
      !confirm(
        `Import "${templateLabel}" starter template?${
          clearExisting
            ? " WARNING: This will clear existing roles, departments, and org levels!"
            : ""
        }`
      )
    )
      return;

    setImporting(true);
    try {
      const res = await importStarterTemplate(selectedTemplate, clearExisting);
      toast.success(res.message);
      setSelectedTemplate("");
    } catch {
      toast.error("Import failed. Cannot clear data when multiple active users exist.");
    } finally {
      setImporting(false);
    }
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
      toast.success("Organisation logo uploaded successfully.");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to upload logo.");
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  }

  function setField(key: keyof SettingsForm, value: string | number | null) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.error("Organisation Name is required.");
      return;
    }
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

      if (updated.primary_colour) {
        applyPrimaryColour(updated.primary_colour);
      }
      refresh();
      setInitialForm(form);
      toast.success("Organisation settings saved successfully.");
    } catch (err: any) {
      const errorData = err?.response?.data;
      if (errorData?.errors) {
        const messages = Object.values(errorData.errors).flat().join(" ");
        toast.error(messages || "Validation failed.");
      } else if (errorData?.message) {
        toast.error(errorData.message);
      } else {
        toast.error("Failed to save settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-60" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-background">
      {/* ─── Top Sticky Action Bar ───────────────────────────────────────── */}
      <div className="sticky top-0 z-20 border-b border-border bg-card/85 px-4 sm:px-6 py-3 backdrop-blur-xs shadow-2xs">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building className="h-4 w-4" />
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                Organisation Settings
              </h1>
              {hasUnsavedChanges && (
                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                  Unsaved Changes
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Configure organizational branding, document serial prefixes, contact credentials, and sector presets.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasUnsavedChanges && initialForm && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setForm(initialForm)}
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
              >
                Discard
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving || !form.name.trim()}
              className="gap-1.5 h-8 font-semibold shadow-xs"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{saving ? "Saving…" : "Save Changes"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ─── Main Content Canvas ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl mx-auto w-full space-y-6">
        {/* Navigation Tabs (ClickUp / Linear style) */}
        <div className="flex items-center gap-1 border-b border-border/80 pb-px overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab("general")}
            className={`flex items-center gap-2 px-3.5 py-2 border-b-2 transition-all shrink-0 ${
              activeTab === "general"
                ? "border-primary text-foreground font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building className="h-4 w-4" />
            <span>General &amp; Profile</span>
          </button>

          <button
            onClick={() => setActiveTab("branding")}
            className={`flex items-center gap-2 px-3.5 py-2 border-b-2 transition-all shrink-0 ${
              activeTab === "branding"
                ? "border-primary text-foreground font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Palette className="h-4 w-4" />
            <span>Branding &amp; Appearance</span>
          </button>

          <button
            onClick={() => setActiveTab("contact")}
            className={`flex items-center gap-2 px-3.5 py-2 border-b-2 transition-all shrink-0 ${
              activeTab === "contact"
                ? "border-primary text-foreground font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Mail className="h-4 w-4" />
            <span>Contact &amp; Legal</span>
          </button>

          <button
            onClick={() => setActiveTab("documents")}
            className={`flex items-center gap-2 px-3.5 py-2 border-b-2 transition-all shrink-0 ${
              activeTab === "documents"
                ? "border-primary text-foreground font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Documents &amp; Compliance</span>
          </button>

          <button
            onClick={() => setActiveTab("starters")}
            className={`flex items-center gap-2 px-3.5 py-2 border-b-2 transition-all shrink-0 ${
              activeTab === "starters"
                ? "border-primary text-foreground font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Sector Starter Packs</span>
          </button>
        </div>

        {/* ═══ TAB 1: GENERAL & PROFILE ══════════════════════════════════════ */}
        {activeTab === "general" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Identity Card */}
            <Card className="lg:col-span-2 shadow-2xs border-border">
              <CardHeader>
                <CardTitle className="text-sm font-bold">Organisation Identity</CardTitle>
                <CardDescription className="text-xs">
                  Official name, acronym, and brand tagline used across reports, memos, and top navigation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="org-name" className="text-xs font-bold text-foreground">
                    Official Organisation Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="org-name"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="e.g. Ministry of Health &amp; Sanitation"
                    className="text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Displayed prominently on document letterheads, sign-off blocks, and certificates.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-short" className="text-xs font-bold text-foreground">
                      Short Name / Acronym
                    </Label>
                    <Input
                      id="org-short"
                      value={form.short_name ?? ""}
                      onChange={(e) => setField("short_name", e.target.value.toUpperCase())}
                      placeholder="e.g. MOH"
                      className="uppercase font-mono text-sm"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Appears on the top navigation bar and avatar badges.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="org-tagline" className="text-xs font-bold text-foreground">
                      Mission / Tagline
                    </Label>
                    <Input
                      id="org-tagline"
                      value={form.tagline ?? ""}
                      onChange={(e) => setField("tagline", e.target.value)}
                      placeholder="e.g. Ensuring Quality Standards &amp; Care"
                      className="text-sm"
                    />
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-timezone" className="text-xs font-bold text-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Timezone
                    </Label>
                    <Input
                      id="org-timezone"
                      value={form.timezone}
                      onChange={(e) => setField("timezone", e.target.value)}
                      placeholder="e.g. Africa/Nairobi or UTC"
                      className="text-sm"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Governs SLA deadlines, countdown calculations, and audit logs.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="org-country" className="text-xs font-bold text-foreground flex items-center gap-1">
                      <Globe className="h-3 w-3" /> Country / Jurisdiction
                    </Label>
                    <Input
                      id="org-country"
                      value={form.country ?? ""}
                      onChange={(e) => setField("country", e.target.value)}
                      placeholder="e.g. Kenya"
                      className="text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Logo Upload Card */}
            <Card className="shadow-2xs border-border flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-sm font-bold">Official Seal / Logo</CardTitle>
                <CardDescription className="text-xs">
                  Institutional emblem printed on official letters, PDFs, and audit trail certificates.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl text-center bg-muted/20">
                  <div className="h-24 w-24 rounded-lg border border-border bg-card shadow-xs flex items-center justify-center overflow-hidden mb-3">
                    {hasLogo ? (
                      <div className="text-xs font-bold text-primary flex flex-col items-center gap-1">
                        <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                        <span>Logo Active</span>
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground flex flex-col items-center gap-1">
                        <Building2 className="h-6 w-6 opacity-40" />
                        <span>No Logo</span>
                      </div>
                    )}
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={logoUploading}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{logoUploading ? "Uploading…" : hasLogo ? "Replace Logo" : "Upload Logo"}</span>
                  </Button>
                  <p className="text-[10px] text-muted-foreground mt-2">
                    PNG, JPG, or SVG. Maximum file size: 2 MB. Square format recommended (512×512).
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ═══ TAB 2: BRANDING & APPEARANCE ══════════════════════════════════ */}
        {activeTab === "branding" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Brand Color Config */}
            <Card className="shadow-2xs border-border">
              <CardHeader>
                <CardTitle className="text-sm font-bold">Primary Brand Colour</CardTitle>
                <CardDescription className="text-xs">
                  Configures the primary hue across buttons, navigation accents, active tabs, and audit stamps.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Current Color Picker & Input */}
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
                  <input
                    type="color"
                    value={form.primary_colour || "#7B68EE"}
                    onChange={(e) => {
                      setField("primary_colour", e.target.value);
                      applyPrimaryColour(e.target.value);
                    }}
                    className="h-10 w-12 cursor-pointer rounded border border-input bg-transparent p-0.5 shrink-0"
                  />
                  <div className="flex-1">
                    <Label className="text-xs font-bold text-foreground">Hex Code</Label>
                    <Input
                      value={form.primary_colour ?? ""}
                      onChange={(e) => {
                        setField("primary_colour", e.target.value);
                        if (/^#[0-9a-f]{6}$/i.test(e.target.value)) {
                          applyPrimaryColour(e.target.value);
                        }
                      }}
                      className="font-mono text-xs uppercase h-8 mt-1"
                      placeholder="#7B68EE"
                      maxLength={7}
                    />
                  </div>
                </div>

                {/* Preset Palettes */}
                <div>
                  <Label className="text-xs font-bold text-foreground mb-2 block">
                    Curated Enterprise Palettes
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BRAND_PALETTE_SWATCHES.map((swatch) => {
                      const isSelected =
                        (form.primary_colour || "").toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.name}
                          type="button"
                          onClick={() => {
                            setField("primary_colour", swatch.hex);
                            applyPrimaryColour(swatch.hex);
                          }}
                          className={`flex flex-col items-start p-2 rounded-lg border text-left transition-all ${
                            isSelected
                              ? "ring-2 ring-primary border-primary bg-primary/5 shadow-xs"
                              : "border-border hover:border-border/80 hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 w-full mb-1">
                            <span
                              className="h-4 w-4 rounded-full border border-black/10 shrink-0"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">
                              {swatch.badge}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-foreground truncate w-full">
                            {swatch.name}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {swatch.hex}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Live Interactive Brand Preview Card */}
            <Card className="shadow-2xs border-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold">Live Interface Preview</CardTitle>
                  <span className="text-[10px] font-mono font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded">
                    REAL-TIME
                  </span>
                </div>
                <CardDescription className="text-xs">
                  Simulates how buttons, badges, and verified signatures render with your chosen brand color.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Simulated Topbar */}
                <div className="rounded-lg border border-border bg-card/60 p-3 shadow-2xs space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Navigation Branding
                  </span>
                  <div className="flex items-center justify-between p-2 rounded bg-background border border-border">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded-md flex items-center justify-center text-white text-xs font-bold shadow-2xs"
                        style={{ backgroundColor: form.primary_colour || "#7B68EE" }}
                      >
                        {(form.short_name || form.name || "P").slice(0, 1).toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-foreground">
                        {form.short_name || form.name || "PTRAIL"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded text-white shadow-2xs"
                        style={{ backgroundColor: form.primary_colour || "#7B68EE" }}
                      >
                        + Create
                      </span>
                    </div>
                  </div>
                </div>

                {/* Simulated Document Workflow Card */}
                <div className="rounded-lg border border-border bg-card/60 p-3 shadow-2xs space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Document Seal &amp; Audit Trail
                  </span>
                  <div
                    className="p-3 rounded-lg border border-l-4 bg-background"
                    style={{ borderLeftColor: form.primary_colour || "#7B68EE" }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: form.primary_colour || "#7B68EE" }}
                      >
                        {form.document_ref_prefix || "PT-"}2026-0042
                      </span>
                      <span className="text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.2 rounded">
                        Approved
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-foreground">
                      Annual Facilities Requisition &amp; SLA Review
                    </p>
                    <div className="mt-2 pt-2 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <ShieldCheck
                          className="h-3.5 w-3.5"
                          style={{ color: form.primary_colour || "#7B68EE" }}
                        />
                        <span>Verified Biometric Sign-Off</span>
                      </span>
                      <span className="font-mono">SHA-256</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ═══ TAB 3: CONTACT & LEGAL ════════════════════════════════════════ */}
        {activeTab === "contact" && (
          <Card className="shadow-2xs border-border max-w-3xl">
            <CardHeader>
              <CardTitle className="text-sm font-bold">Contact &amp; Legal Details</CardTitle>
              <CardDescription className="text-xs">
                Official contact coordinates printed on dispatch memos, invoices, and legal notices.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="c-email" className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Mail className="h-3 w-3" /> Official Email
                  </Label>
                  <Input
                    id="c-email"
                    type="email"
                    value={form.email ?? ""}
                    onChange={(e) => setField("email", e.target.value)}
                    placeholder="governance@organisation.org"
                    className="text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="c-phone" className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Phone className="h-3 w-3" /> Phone Number
                  </Label>
                  <Input
                    id="c-phone"
                    value={form.phone ?? ""}
                    onChange={(e) => setField("phone", e.target.value)}
                    placeholder="+254 20 123 4567"
                    className="text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="c-web" className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Official Website
                  </Label>
                  <Input
                    id="c-web"
                    value={form.website ?? ""}
                    onChange={(e) => setField("website", e.target.value)}
                    placeholder="https://www.organisation.org"
                    className="text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="c-country" className="text-xs font-bold text-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Headquarters Country
                  </Label>
                  <Input
                    id="c-country"
                    value={form.country ?? ""}
                    onChange={(e) => setField("country", e.target.value)}
                    placeholder="Kenya"
                    className="text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-addr" className="text-xs font-bold text-foreground">
                  Registered Physical Address
                </Label>
                <textarea
                  id="c-addr"
                  rows={2}
                  value={form.address ?? ""}
                  onChange={(e) => setField("address", e.target.value)}
                  placeholder="e.g. Cathedral Road, Capital City, P.O. Box 30016-00100"
                  className="w-full rounded-md border border-input bg-background p-2 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* ═══ TAB 4: DOCUMENTS & COMPLIANCE ═════════════════════════════════ */}
        {activeTab === "documents" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-2xs border-border">
              <CardHeader>
                <CardTitle className="text-sm font-bold">Document Serial Numbering</CardTitle>
                <CardDescription className="text-xs">
                  Automated reference numbering format applied to all newly created documents.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="d-prefix" className="text-xs font-bold text-foreground">
                    Document Reference Prefix
                  </Label>
                  <Input
                    id="d-prefix"
                    value={form.document_ref_prefix ?? ""}
                    onChange={(e) => setField("document_ref_prefix", e.target.value.toUpperCase())}
                    className="uppercase font-mono text-sm max-w-xs"
                    maxLength={10}
                    placeholder="e.g. PT-"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Recommended 2 to 5 letters followed by a hyphen (e.g. PT-, MOH-, DOC-).
                  </p>
                </div>

                {/* Live Reference Sample Preview */}
                <div className="p-3 rounded-lg border border-border bg-muted/20 text-xs">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    Live Reference Preview:
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      {form.document_ref_prefix || "PT-"}2026-0001
                    </span>
                    <span className="text-muted-foreground text-xs font-mono">
                      (Sequential year-based counter)
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-1.5">
                  <Label htmlFor="d-size" className="text-xs font-bold text-foreground flex items-center justify-between">
                    <span>Maximum Attachment File Size</span>
                    <span className="font-mono text-primary font-bold">
                      {form.max_attachment_size_mb || 25} MB
                    </span>
                  </Label>
                  <input
                    type="range"
                    id="d-size"
                    min={5}
                    max={250}
                    step={5}
                    value={form.max_attachment_size_mb || 25}
                    onChange={(e) => setField("max_attachment_size_mb", Number(e.target.value))}
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Enforced during document creation and verification step uploads (default: 25 MB).
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-2xs border-border">
              <CardHeader>
                <CardTitle className="text-sm font-bold">Compliance &amp; Immutable Audit</CardTitle>
                <CardDescription className="text-xs">
                  Standard regulatory settings governing biometric sign-offs and tamper verification.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-start gap-2.5 p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5">
                  <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-foreground">SHA-256 Cryptographic Sealing</h5>
                    <p className="text-muted-foreground mt-0.5">
                      Every approval, rejection, and reversal is hashed into an immutable audit trail
                      with timestamp, actor ID, and IP address logging.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-lg border border-border bg-muted/20">
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-foreground">Multi-Stage Sign-Off Gates</h5>
                    <p className="text-muted-foreground mt-0.5">
                      Documents advance strictly when all required signatories for that role have
                      completed their biometric review step.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ═══ TAB 5: SECTOR STARTER PACKS ═══════════════════════════════════ */}
        {activeTab === "starters" && (
          <Card className="shadow-2xs border-border">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                <CardTitle className="text-base font-bold">Sector Starter Packs</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Pre-load industry-tailored organizational hierarchies, roles, departments, and workflow gates in 1 click.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {Object.entries(templates).map(([key, label]) => {
                  const isSelected = selectedTemplate === key;
                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedTemplate(key)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between ${
                        isSelected
                          ? "ring-2 ring-primary border-primary bg-primary/5 shadow-xs"
                          : "border-border hover:border-border/80 hover:bg-muted/40"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                            {key.includes("hospital") || key.includes("health") ? (
                              <Stethoscope className="h-4 w-4" />
                            ) : key.includes("finance") || key.includes("bank") ? (
                              <Landmark className="h-4 w-4" />
                            ) : (
                              <Briefcase className="h-4 w-4" />
                            )}
                          </div>
                          {isSelected && (
                            <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded uppercase">
                              Selected
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-sm text-foreground">{label}</h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          Configures standard approval chains, role hierarchies, and departmental structures for this sector.
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Pre-configured</span>
                        <span className="font-semibold text-foreground">1-Click Load</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-xs font-bold text-foreground">Import Safety Options</h5>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Existing data will be safely preserved unless you explicitly enable the clear option below.
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer font-medium select-none pt-1">
                  <input
                    type="checkbox"
                    checked={clearExisting}
                    onChange={(e) => setClearExisting(e.target.checked)}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                  <span>Clear existing roles, departments &amp; org levels before import</span>
                  <span className="text-destructive font-bold">(Irreversible)</span>
                </label>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Button
                  onClick={handleImport}
                  disabled={importing || !selectedTemplate}
                  className="gap-1.5 font-bold shadow-xs"
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>{importing ? "Importing Sector Hierarchy…" : "Import Selected Sector Pack"}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

