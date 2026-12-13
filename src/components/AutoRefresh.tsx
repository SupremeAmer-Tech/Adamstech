"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reloads the server data on this page every so often while the tab is open, so live numbers stay live. */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [router, seconds]);

  return null;
}
