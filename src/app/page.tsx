"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getOnboardingStatus } from "@/lib/endpoints";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    getOnboardingStatus()
      .then((status) => {
        const configured = status.is_configured === true;
        router.replace(configured ? "/login" : "/setup");
      })
      .catch(() => {
        // Keep the first-run path usable when the status request is temporarily
        // unavailable; the setup page will surface any API connection error.
        router.replace("/setup");
      });
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
      Loading PTrail…
    </div>
  );
}
