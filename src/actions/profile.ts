"use server";

import { revalidatePath } from "next/cache";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { authForAction } from "@/lib/session";

// The same pattern the database checks.
const PHONE = /^\+?[0-9 ()-]{7,20}$/;

export async function updatePhone(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const phone = field(formData, "phone");
  if (phone !== "" && !PHONE.test(phone)) {
    return failed("Enter a valid phone number, for example +234 801 234 5678.");
  }

  const { error } = await auth.supabase
    .from("profiles")
    .update({ phone: phone === "" ? null : phone })
    .eq("id", auth.userId);
  if (error) return failed(dbMessage(error));

  revalidatePath("/profile");
  return done(phone === "" ? "Phone number removed." : "Phone number saved.");
}
