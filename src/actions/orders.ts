"use server";

import { revalidatePath } from "next/cache";
import { validateOrder, type OrderErrors } from "@/domain/orders";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { isUuid } from "@/lib/is-uuid";
import { authForAction } from "@/lib/session";

export type CreateJobResult =
  | { ok: true; id: string }
  | { ok: false; message: string; errors?: OrderErrors };

/** Places a new job for the signed-in person. Everything is checked again here, not just in the form. */
export async function createJob(input: unknown): Promise<CreateJobResult> {
  const auth = await authForAction(["client", "staff", "admin"]);
  if (!auth.ok) return { ok: false, message: auth.error };

  const result = validateOrder(input);
  if (!result.ok) {
    return { ok: false, message: "Please check the details you entered.", errors: result.errors };
  }
  const order = result.value;

  const { data, error } = await auth.supabase
    .from("jobs")
    .insert({
      client_id: auth.userId,
      category: order.category,
      service: order.service,
      description: order.description,
      address: order.address,
      landmark: order.landmark,
      lat: order.lat,
      lng: order.lng,
      country: order.country,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, message: dbMessage(error) };

  revalidatePath("/orders");
  return { ok: true, id: (data as { id: string }).id };
}

/** Cancels a job that has not started yet. The database decides whether it is still allowed. */
export async function cancelJob(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const jobId = field(formData, "job_id");
  if (!isUuid(jobId)) return failed("That request could not be found.");

  const { error } = await auth.supabase.rpc("set_job_status", {
    p_job: jobId,
    p_status: "cancelled",
  });
  if (error) return failed(dbMessage(error));

  revalidatePath("/orders");
  revalidatePath("/orders/[id]", "page");
  return done("Your request was cancelled.");
}
