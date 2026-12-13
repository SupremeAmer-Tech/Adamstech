import { redirect } from "next/navigation";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getViewer, type Viewer } from "@/lib/viewer";
import type { Role } from "@/types/database";

export type SignedInViewer = Viewer & { userId: string; role: Role };

/**
 * For pages. Sends guests to sign in and sends people without the right role home.
 * `next` is where to return after signing in.
 */
export async function requirePage(roles: readonly Role[] | null, next: string): Promise<SignedInViewer> {
  const viewer = await getViewer();
  if (viewer.role === "guest" || viewer.userId === null) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (roles !== null && !roles.includes(viewer.role)) {
    redirect("/");
  }
  return viewer as SignedInViewer;
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

export type ActionAuth =
  | { ok: true; supabase: ServerClient; userId: string; role: Role; name: string | null }
  | { ok: false; error: string };

/** For server actions. Checks the person is signed in and has one of the allowed roles. */
export async function authForAction(roles: readonly Role[] | null = null): Promise<ActionAuth> {
  if (!hasSupabase) return { ok: false, error: "The service is not set up yet." };
  const viewer = await getViewer();
  if (viewer.role === "guest" || viewer.userId === null) {
    return { ok: false, error: "Please sign in first." };
  }
  if (roles !== null && !roles.includes(viewer.role)) {
    return { ok: false, error: "You are not allowed to do that." };
  }
  return {
    ok: true,
    supabase: await createClient(),
    userId: viewer.userId,
    role: viewer.role,
    name: viewer.name,
  };
}
