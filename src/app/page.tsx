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
        // Backend unreachable — send to login and let that page surface the error.
        router.replace("/login");
      });
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
      Loading PTrail…
    </div>
  );
}
