import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

/** Starts Google sign-in. Returns an error message, or null when the browser is being redirected to Google. */
export async function signInWithGoogle(next: string): Promise<string | null> {
  if (!hasSupabase) return "Sign-in is not set up yet.";

  const supabase = createClient();
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  return error ? error.message : null;
}

export async function signOut(): Promise<void> {
  if (!hasSupabase) return;
  await createClient().auth.signOut();
}
