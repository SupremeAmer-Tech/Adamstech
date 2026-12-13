// The shape every form action returns, and a way to turn database errors into plain words.

export type FormState = { ok: boolean; message: string } | null;

export const done = (message: string): FormState => ({ ok: true, message });
export const failed = (message: string): FormState => ({ ok: false, message });

interface DbError {
  message: string;
  code?: string;
}

/**
 * Our database functions raise readable messages (code P0001), so those pass through.
 * Everything else (permissions, constraints, network) becomes a short generic line.
 */
export function dbMessage(error: DbError | null | undefined, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  if (error.code === "P0001") return error.message;
  if (error.code === "23505") return "That already exists.";
  if (error.code === "42501") return "You are not allowed to do that.";
  if (error.code === "23514" || error.code === "22P02") return "Some of the details are not valid. Please check them.";
  return fallback;
}

/** Reads a text field from a form, trimmed. Missing fields become an empty string. */
export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}
