"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WorkflowHeroIllustration } from "@/components/illustrations";

import { login, getOrgSettings } from "@/lib/endpoints";
import { setToken } from "@/lib/api";
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface OrgBrand {
  name: string;
  short_name?: string | null;
  tagline?: string | null;
  has_logo: boolean;
  primary_colour?: string | null;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justSetUp = searchParams.get("setup") === "complete";
  // Redirect destination preserved by middleware (future use).
  const next = searchParams.get("next") ?? "/dashboard";

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brand, setBrand] = useState<OrgBrand | null>(null);
  // Stable cache-buster generated once on mount so the logo does not flicker on re-renders.
  const cacheBuster = useRef(Date.now());

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    // getOrgSettings uses publicApi — no auth required, no 401 interceptor.
    getOrgSettings()
      .then((s) => {
        setBrand({
          name: s.name,
          short_name: s.short_name,
          tagline: s.tagline,
          has_logo: s.has_logo,
          primary_colour: s.primary_colour,
        });
        if (s.primary_colour) {
          document.documentElement.style.setProperty("--login-brand", s.primary_colour);
        }
      })
      .catch(() => {
        // Branding is non-critical — silently fall back to defaults.
      });
  }, []);

  const logoUrl = `${API_BASE}/api/admin/settings/logo?t=${cacheBuster.current}`;
  const initials = (brand?.short_name ?? brand?.name ?? "PT").slice(0, 2).toUpperCase();

  async function onSubmit(values: LoginFormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const { token } = await login(values.email, values.password);
      setToken(token);
      // Replace so the login page is not in the history stack.
      router.replace(next);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const message =
          err.response?.data?.message ??
          err.response?.data?.errors?.email?.[0] ??
          "Invalid credentials.";
        setError(String(message));
      } else {
        setError("Something went wrong. Try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* ── Left illustration panel (hidden on mobile) ── */}
      <div className="hidden lg:flex lg:flex-1 flex-col items-center justify-center bg-card border-r border-border relative overflow-hidden px-12">
        {/* Gradient blob background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10 pointer-events-none" />
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/8 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-primary/6 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
          <WorkflowHeroIllustration size={300} className="mb-8 drop-shadow-xl" />

          <h2 className="text-2xl font-bold tracking-tight text-foreground mb-2">
            Smart Document Workflows
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-8">
            Route, review, stamp, and audit every document with real-time SLA tracking and AI-powered briefings.
          </p>

          {/* Feature highlights */}
          <div className="grid grid-cols-2 gap-3 w-full text-left">
            {[
              { label: "AI Daily Briefing", desc: "Auto-generated queue summaries" },
              { label: "SLA Enforcement", desc: "Real-time deadline tracking" },
              { label: "Digital Stamps", desc: "Cryptographic audit trail" },
              { label: "Multi-level Review", desc: "Org hierarchy approvals" },
            ].map((f) => (
              <div key={f.label} className="rounded-lg border border-border bg-background/60 p-3">
                <p className="text-xs font-semibold text-foreground">{f.label}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex flex-1 lg:max-w-md items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm space-y-6">

          {/* Org branding */}
          <div className="flex flex-col items-center gap-3 text-center">
            {brand?.has_logo ? (
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border bg-background shadow-md">
                <img src={logoUrl} alt={brand.name} className="h-full w-full object-contain p-1.5" />
              </div>
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground shadow-md">
                {initials}
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                {brand?.name ?? "PTrail"}
              </h1>
              {brand?.tagline && (
                <p className="text-xs text-muted-foreground">{brand.tagline}</p>
              )}
            </div>
          </div>

          {/* Form card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-base font-semibold">Sign in</h2>
              <p className="text-sm text-muted-foreground">
                {justSetUp
                  ? "Setup complete — sign in with your administrator account."
                  : "Enter your credentials to continue."}
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="you@example.com"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>

              {error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    Signing in…
                  </span>
                ) : (
                  "Sign in"
                )}
              </Button>
            </form>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Powered by PTrail · Document Workflow Management
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
