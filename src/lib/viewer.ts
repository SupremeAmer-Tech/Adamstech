import { cache } from "react";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile, ViewerRole } from "@/types/database";

export interface Viewer {
  role: ViewerRole;
  userId: string | null;
  name: string | null;
}

const GUEST: Viewer = { role: "guest", userId: null, name: null };

/** Who is looking at the site: a guest, or a signed-in client, staff member or admin. */
export const getViewer = cache(async (): Promise<Viewer> => {
  if (!hasSupabase) return GUEST;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return GUEST;

  const { data } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();
  const profile = data as Pick<Profile, "full_name" | "role"> | null;

  const googleName: unknown = user.user_metadata?.full_name;

  return {
    role: profile?.role ?? "client",
    userId: user.id,
    name: profile?.full_name ?? (typeof googleName === "string" ? googleName : null),
  };
});
