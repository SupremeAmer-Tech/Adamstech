"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** A bell with the number of unread notifications. Updates live and falls back to a slow refresh. */
export function NotificationBell({ userId }: { userId: string }) {
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    const { count } = await createClient()
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null);
    if (count !== null) setUnread(count);
  }, [userId]);

  useEffect(() => {
    void refresh();
    const supabase = createClient();
    const channel = supabase
      .channel(`bell-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        () => void refresh(),
      )
      .subscribe();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 60_000);
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [userId, refresh]);

  return (
    <Link
      href="/notifications"
      className="bell"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z" strokeLinejoin="round" />
        <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
      </svg>
      {unread > 0 ? <span key={unread} className="bell-count">{unread > 99 ? "99+" : unread}</span> : null}
    </Link>
  );
}
