import { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Temporary links for files in a private bucket. Returns a map from storage path to link.
 * Paths the person is not allowed to see are simply missing from the map.
 */
export async function signedUrls(
  supabase: ServerClient,
  bucket: string,
  paths: readonly string[],
  expiresInSeconds = 3600,
): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await supabase.storage.from(bucket).createSignedUrls([...paths], expiresInSeconds);
  const urls: Record<string, string> = {};
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urls[entry.path] = entry.signedUrl;
  }
  return urls;
}
