"use server";

import { revalidatePath } from "next/cache";
import { validateReview } from "@/domain/reviews";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { isUuid } from "@/lib/is-uuid";
import { authForAction } from "@/lib/session";

/** Saves the customer's review of a finished job. The database sets the name shown. */
export async function submitReview(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const jobId = field(formData, "job_id");
  if (!isUuid(jobId)) return failed("That job could not be found.");

  const checked = validateReview(Number(field(formData, "rating")), field(formData, "comment"));
  if (!checked.ok) return failed(checked.error);

  const { error } = await auth.supabase.from("reviews").insert({
    user_id: auth.userId,
    job_id: jobId,
    rating: checked.rating,
    comment: checked.comment,
  });
  if (error) {
    if (error.code === "23505") return failed("You have already reviewed this job.");
    if (error.code === "42501") return failed("You can review a job once it is done.");
    return failed(dbMessage(error));
  }

  revalidatePath("/");
  revalidatePath("/testimonials");
  revalidatePath("/orders/[id]", "page");
  return done("Thank you. Your review will appear on the site once our team has approved it.");
}
