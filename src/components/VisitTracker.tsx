"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const KEY = "vid";
let memoryId: string | null = null;
let firstView = true;

/** A random id kept in this browser, so repeat visits can be told apart. It holds no personal details. */
function visitorId(): string {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored && /^[A-Za-z0-9_-]{8,64}$/.test(stored)) return stored;
    const fresh = crypto.randomUUID();
    localStorage.setItem(KEY, fresh);
    return fresh;
  } catch {
    memoryId ??= Math.random().toString(36).slice(2) + Date.now().toString(36);
    return memoryId;
  }
}

/**
 * Reports each page a visitor opens, so the admin can see traffic. It sends nothing when the browser
 * asks not to be tracked, and never reports the admin area.
 */
export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (navigator.doNotTrack === "1") return;
    if (pathname.startsWith("/admin")) return;

    const body = JSON.stringify({
      vid: visitorId(),
      path: pathname,
      // The page that sent the visitor is only known for the first page they open.
      ref: firstView ? document.referrer : "",
    });
    firstView = false;

    try {
      const sent = navigator.sendBeacon("/api/visit", new Blob([body], { type: "application/json" }));
      if (sent) return;
    } catch {
      // Fall through to a normal request.
    }
    void fetch("/api/visit", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(
      () => undefined,
    );
  }, [pathname]);

  return null;
}
