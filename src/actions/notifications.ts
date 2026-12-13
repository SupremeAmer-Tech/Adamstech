"use server";

import { revalidatePath } from "next/cache";
import { dbMessage, done, failed, type FormState } from "@/lib/action";
import { safeNext } from "@/lib/format";
import { isUuid } from "@/lib/is-uuid";
import { authForAction } from "@/lib/session";

export async function markAllRead(_previous: FormState, _formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const { error } = await auth.supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", auth.userId)
    .is("read_at", null);
  if (error) return failed(dbMessage(error));

  revalidatePath("/notifications");
  return done("All notifications are marked as read.");
}

/**
 * Marks one notification as read and returns the page it points to.
 * The "open" link on the notifications page uses this, so opening a notification reads it.
 */
export async function markRead(id: string): Promise<{ href: string }> {
  const fallback = { href: "/notifications" };
  if (!isUuid(id)) return fallback;

  const auth = await authForAction();
  if (!auth.ok) return fallback;

  const { data } = await auth.supabase
    .from("notifications")
    .select("href, read_at")
    .eq("id", id)
    .eq("user_id", auth.userId)
    .maybeSingle();
  const row = data as { href: string | null; read_at: string | null } | null;
  if (!row) return fallback;

  if (row.read_at === null) {
    await auth.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", auth.userId);
    revalidatePath("/notifications");
  }
  return { href: row.href ? safeNext(row.href) : "/notifications" };
}
