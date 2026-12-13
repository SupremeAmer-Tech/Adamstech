import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { serverEnv } from "@/lib/server-env";

/**
 * A client that ignores row-level security. Server only, and only for things a person
 * must never do themselves: writing AI replies and settling online payments.
 * Always check who is asking before using it.
 */
export function createAdminClient() {
  if (!env.supabaseUrl || !serverEnv.supabaseServiceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  }
  return createClient(env.supabaseUrl, serverEnv.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
