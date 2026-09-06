"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getOrgSettings, type OrgSettings } from "@/lib/endpoints";
import { getToken } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function getLogoUrl(): string {
  const token = getToken();
  const url = new URL(`${API_BASE}/api/admin/settings/logo`);
  if (token) url.searchParams.set("token", token);
  url.searchParams.set("t", String(Date.now()));
  return url.toString();
}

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

interface OrgBranding {
  name: string;
  short_name: string | null;
  tagline: string | null;
  has_logo: boolean;
  logoUrl: string;
  refresh: () => void;
}

const OrgBrandingContext = createContext<OrgBranding>({
  name: "Organization",
  short_name: null,
  tagline: null,
  has_logo: false,
  logoUrl: "",
  refresh: () => {},
});

export function useOrgBranding() {
  return useContext(OrgBrandingContext);
}

export function OrgThemeProvider({ children }: { children?: ReactNode }) {
  const [settings, setSettings] = useState<Pick<OrgSettings, "name" | "short_name" | "tagline" | "has_logo" | "primary_colour"> | null>(null);
  const [logoUrl, setLogoUrl] = useState("");

  function applyColour(hex: string) {
    const oklch = hexToOklch(hex);
    if (!oklch) return;
    const root = document.documentElement;
    root.style.setProperty("--primary", oklch);
    root.style.setProperty("--sidebar-primary", oklch);
    root.style.setProperty("--ring", oklch);
  }

  function load() {
    getOrgSettings()
      .then((s) => {
        setSettings(s);
        if (s.has_logo) {
          setLogoUrl(getLogoUrl());
        } else {
          setLogoUrl("");
        }
        if (s.primary_colour) applyColour(s.primary_colour);
      })
      .catch(() => {});
  }

  useEffect(() => { load(); }, []);

  return (
    <OrgBrandingContext.Provider value={{
      name: settings?.name ?? "PTrail",
      short_name: settings?.short_name ?? null,
      tagline: settings?.tagline ?? null,
      has_logo: settings?.has_logo ?? false,
      logoUrl,
      refresh: load,
    }}>
      {children}
    </OrgBrandingContext.Provider>
  );
}
