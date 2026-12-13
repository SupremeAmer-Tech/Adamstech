// Small helpers shared by the staff and admin actions. Not a "use server" file.

import { env } from "@/lib/env";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Image addresses must point at our own public project-images bucket (or be empty). */
export function isOwnImageUrl(value: string): boolean {
  if (value === "") return true;
  return env.supabaseUrl !== "" && value.startsWith(`${env.supabaseUrl}/storage/v1/object/public/project-images/`);
}

/** A whole number from a form field, or null when it is empty or not a whole number. */
export function wholeNumber(value: string): number | null {
  if (!/^\d{1,6}$/.test(value)) return null;
  return Number(value);
}
