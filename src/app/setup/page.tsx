"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import axios from "axios";
import { Check, Building2, UserCircle, Layers, ClipboardCheck, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import { getOnboardingStatus, setupOrganisation } from "@/lib/endpoints";
import { setupFormSchema, type SetupFormValues } from "@/lib/validation/onboarding";
import type { StarterTemplateKey } from "@/types";

type SetupFormInput = z.input<typeof setupFormSchema>;

const STEPS = [
  { label: "Organisation", icon: Building2, description: "Basic details about your organisation" },
  { label: "Administrator", icon: UserCircle, description: "Create the super admin account" },
  { label: "Starter Template", icon: Layers, description: "Pre-load roles and departments" },
  { label: "Review", icon: ClipboardCheck, description: "Confirm and complete setup" },
] as const;

const TIMEZONES = [
  "Africa/Kampala",
  "Africa/Nairobi",
  "Africa/Dar_es_Salaam",
  "Africa/Kigali",
  "Africa/Juba",
  "UTC",
];

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SetupFormInput, unknown, SetupFormValues>({
    resolver: zodResolver(setupFormSchema),
    defaultValues: {
      timezone: "Africa/Kampala",
      primary_colour: "#4f46e5",
      document_ref_prefix: "DOC",
      max_attachment_size_mb: 50,
      starter_template: "",
    },
  });

  useEffect(() => {
    getOnboardingStatus()
      .then((status) => {
        if (status.is_configured) {
          router.replace("/login");
          return;
        }
        setTemplates(status.starter_templates as unknown as Record<string, string>);
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [router]);

  const stepFields: Partial<Record<number, (keyof SetupFormValues)[]>> = {
    0: ["organisation_name", "short_name", "tagline", "timezone", "country", "address", "phone", "email", "website", "primary_colour", "document_ref_prefix", "max_attachment_size_mb"],
    1: ["admin_name", "admin_email", "admin_password", "admin_password_confirmation"],
    2: ["starter_template"],
    3: [],
  };

  async function goNext() {
    const valid = await trigger(stepFields[step] ?? []);
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function onSubmit(values: SetupFormValues) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await setupOrganisation({
        ...values,
        starter_template: (values.starter_template || undefined) as StarterTemplateKey | undefined,
      });
      router.push("/login?setup=complete");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const validationErrors = err.response?.data?.errors as Record<string, string[]> | undefined;
        const message =
          err.response?.data?.message ??
          Object.values(validationErrors ?? {})[0]?.[0] ??
          "Setup failed. Check your details and try again.";
        setSubmitError(String(message));
      } else {
        setSubmitError("Setup failed. Check your details and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Checking system status…</p>
        </div>
      </div>
    );
  }

  const values = watch();
  const StepIcon = STEPS[step].icon;

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left panel */}
      <div className="hidden w-72 shrink-0 flex-col justify-between border-r bg-muted/30 p-8 lg:flex">
        <div>
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              PT
            </div>
            <span className="text-sm font-semibold">PTrail Setup</span>
          </div>

          <nav className="space-y-1">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const done = i < step;
              const active = i === step;
              return (
                <div
                  key={i}
                  className={`flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                    active ? "bg-primary/10 text-primary" : done ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                    done ? "border-primary bg-primary text-primary-foreground" :
                    active ? "border-primary text-primary" :
                    "border-muted-foreground/40"
                  }`}>
                    {done ? <Check className="h-3 w-3" /> : i + 1}
                  </div>
                  <div>
                    <div className={`text-sm font-medium ${active ? "text-primary" : ""}`}>{s.label}</div>
                    <div className="text-xs text-muted-foreground leading-tight">{s.description}</div>
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        <p className="text-xs text-muted-foreground">
          PTrail · Document Workflow Management
        </p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col">
        {/* Mobile step indicator */}
        <div className="flex items-center gap-2 border-b px-6 py-4 lg:hidden">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
            PT
          </div>
          <span className="text-sm font-medium text-muted-foreground">
            Step {step + 1} of {STEPS.length}
          </span>
          <div className="ml-auto flex gap-1">
            {STEPS.map((_, i) => (
              <div key={i} className={`h-1.5 w-6 rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>
        </div>

        <div className="flex flex-1 items-start justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-xl">
            {/* Step header */}
            <div className="mb-8">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <StepIcon className="h-5 w-5 text-primary" />
              </div>
              <h2 className="text-xl font-bold tracking-tight">{STEPS[step].label}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{STEPS[step].description}</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
              {/* ── Step 0: Organisation ── */}
              {step === 0 && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="organisation_name">Organisation name <span className="text-destructive">*</span></Label>
                    <Input id="organisation_name" placeholder="e.g. Acme Corporation or National Authority" {...register("organisation_name")} />
                    {errors.organisation_name && <p className="text-xs text-destructive">{errors.organisation_name.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="short_name">Short name</Label>
                      <Input id="short_name" placeholder="e.g. ACME" {...register("short_name")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="document_ref_prefix">Reference prefix</Label>
                      <Input id="document_ref_prefix" placeholder="DOC" {...register("document_ref_prefix")} />
                      {errors.document_ref_prefix && <p className="text-xs text-destructive">{errors.document_ref_prefix.message}</p>}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="tagline">Tagline <span className="text-muted-foreground text-xs">(optional)</span></Label>
                    <Input id="tagline" placeholder="e.g. Integrity & Transparency in Governance" {...register("tagline")} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="timezone">Timezone <span className="text-destructive">*</span></Label>
                      <Select value={values.timezone} onValueChange={(v) => v && setValue("timezone", v)}>
                        <SelectTrigger id="timezone"><SelectValue placeholder="Select timezone" /></SelectTrigger>
                        <SelectContent>
                          {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {errors.timezone && <p className="text-xs text-destructive">{errors.timezone.message}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="country">Country</Label>
                      <Input id="country" placeholder="e.g. Uganda, Kenya, United States" {...register("country")} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" {...register("address")} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone</Label>
                      <Input id="phone" {...register("phone")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Organisation email</Label>
                      <Input id="email" type="email" {...register("email")} />
                      {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="website">Website</Label>
                      <Input id="website" placeholder="https://" {...register("website")} />
                      {errors.website && <p className="text-xs text-destructive">{errors.website.message}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="primary_colour">Brand colour</Label>
                      <div className="flex gap-2">
                        <input
                          id="primary_colour"
                          type="color"
                          className="h-9 w-12 cursor-pointer rounded-md border border-input p-1"
                          value={values.primary_colour || "#4f46e5"}
                          onChange={(e) => setValue("primary_colour", e.target.value, { shouldValidate: true, shouldDirty: true })}
                        />
                        <Input
                          aria-label="Primary colour hex"
                          value={values.primary_colour || ""}
                          onChange={(e) => setValue("primary_colour", e.target.value, { shouldValidate: true, shouldDirty: true })}
                        />
                      </div>
                      {errors.primary_colour && <p className="text-xs text-destructive">{errors.primary_colour.message}</p>}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="max_attachment_size_mb">Max attachment size (MB)</Label>
                    <Input id="max_attachment_size_mb" type="number" className="max-w-[140px]" {...register("max_attachment_size_mb")} />
                    {errors.max_attachment_size_mb && <p className="text-xs text-destructive">{errors.max_attachment_size_mb.message}</p>}
                  </div>
                </div>
              )}

              {/* ── Step 1: Administrator ── */}
              {step === 1 && (
                <div className="space-y-5">
                  <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
                    This account gets the <strong>super_admin</strong> role with full system access — use it to manage roles, workflows, and users.
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin_name">Full name <span className="text-destructive">*</span></Label>
                    <Input id="admin_name" placeholder="e.g. John Doe" {...register("admin_name")} />
                    {errors.admin_name && <p className="text-xs text-destructive">{errors.admin_name.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin_email">Email address <span className="text-destructive">*</span></Label>
                    <Input id="admin_email" type="email" placeholder="admin@example.com" {...register("admin_email")} />
                    {errors.admin_email && <p className="text-xs text-destructive">{errors.admin_email.message}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="admin_password">Password <span className="text-destructive">*</span></Label>
                      <Input id="admin_password" type="password" {...register("admin_password")} />
                      {errors.admin_password && <p className="text-xs text-destructive">{errors.admin_password.message}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="admin_password_confirmation">Confirm password <span className="text-destructive">*</span></Label>
                      <Input id="admin_password_confirmation" type="password" {...register("admin_password_confirmation")} />
                      {errors.admin_password_confirmation && <p className="text-xs text-destructive">{errors.admin_password_confirmation.message}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 2: Starter Template ── */}
              {step === 2 && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    A starter template pre-loads org levels, roles, and departments for your sector. You can edit everything afterward. Skip to start with a minimal setup.
                  </p>
                  <div className="grid gap-2.5">
                    <button
                      type="button"
                      onClick={() => setValue("starter_template", "")}
                      className={`group relative rounded-xl border-2 p-4 text-left transition-all ${
                        !values.starter_template ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium text-sm">None — start blank</div>
                          <div className="mt-0.5 text-xs text-muted-foreground">Just the minimal super_admin and auditor roles.</div>
                        </div>
                        {!values.starter_template && (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary">
                            <Check className="h-3 w-3 text-primary-foreground" />
                          </div>
                        )}
                      </div>
                    </button>
                    {Object.entries(templates).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setValue("starter_template", key as StarterTemplateKey)}
                        className={`group relative rounded-xl border-2 p-4 text-left transition-all ${
                          values.starter_template === key ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-sm">{label}</div>
                          </div>
                          {values.starter_template === key && (
                            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary">
                              <Check className="h-3 w-3 text-primary-foreground" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Step 3: Review ── */}
              {step === 3 && (
                <div className="space-y-3">
                  <div className="rounded-xl border bg-card p-4 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Organisation</p>
                    <p className="font-semibold">{values.organisation_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {[values.timezone, values.country].filter(Boolean).join(" · ")}
                    </p>
                    {values.primary_colour && (
                      <div className="flex items-center gap-2 pt-1">
                        <div className="h-4 w-4 rounded-full border" style={{ background: values.primary_colour }} />
                        <span className="text-xs text-muted-foreground">{values.primary_colour}</span>
                      </div>
                    )}
                  </div>
                  <div className="rounded-xl border bg-card p-4 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Administrator</p>
                    <p className="font-semibold">{values.admin_name}</p>
                    <p className="text-sm text-muted-foreground">{values.admin_email}</p>
                  </div>
                  <div className="rounded-xl border bg-card p-4 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Starter Template</p>
                    <p className="font-semibold">
                      {values.starter_template ? templates[values.starter_template] : "None (blank setup)"}
                    </p>
                  </div>
                  {submitError && (
                    <div className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
                      {submitError}
                    </div>
                  )}
                </div>
              )}

              {/* Navigation */}
              <div className="mt-8 flex items-center justify-between">
                <Button type="button" variant="outline" onClick={goBack} disabled={step === 0 || submitting}>
                  Back
                </Button>
                {step < STEPS.length - 1 ? (
                  <Button type="button" onClick={goNext} className="gap-1.5">
                    Continue <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" disabled={submitting} className="gap-1.5">
                    {submitting ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                        Setting up…
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" />
                        Complete setup
                      </>
                    )}
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
