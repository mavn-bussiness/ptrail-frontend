"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brand, setBrand] = useState<OrgBrand | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    getOrgSettings()
      .then((s) => {
        setBrand({
          name: s.name,
          short_name: s.short_name,
          tagline: s.tagline,
          has_logo: s.has_logo,
          primary_colour: s.primary_colour,
        });
        // Apply brand colour to the page
        if (s.primary_colour) {
          document.documentElement.style.setProperty("--login-brand", s.primary_colour);
        }
      })
      .catch(() => {});
  }, []);

  const logoUrl = `${API_BASE}/api/admin/settings/logo?t=${Date.now()}`;
  const initials = (brand?.short_name ?? brand?.name ?? "PT").slice(0, 2).toUpperCase();

  async function onSubmit(values: LoginFormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const { token } = await login(values.email, values.password);
      setToken(token);
      router.push("/dashboard");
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
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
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
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
