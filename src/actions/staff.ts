"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/actions/util";
import { isJobStatus } from "@/domain/jobs";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { authForAction } from "@/lib/session";

const AVAILABILITY = ["available", "busy", "off_duty"];

export async function setAvailability(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["staff", "admin"]);
  if (!auth.ok) return failed(auth.error);

  const value = field(formData, "availability");
  if (!AVAILABILITY.includes(value)) return failed("Choose your availability.");

  const { error } = await auth.supabase.from("profiles").update({ availability: value }).eq("id", auth.userId);
  if (error) return failed(dbMessage(error));

  revalidatePath("/staff");
  revalidatePath("/admin/people");
  return done("Availability saved.");
}

/** A staff member moves their own job one step forward. The database enforces who may do what. */
export async function setJobStatus(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["staff", "admin"]);
  if (!auth.ok) return failed(auth.error);

  const jobId = field(formData, "job_id");
  const status = field(formData, "status");
  if (!isUuid(jobId) || !isJobStatus(status)) return failed("That change is not valid.");

  const { error } = await auth.supabase.rpc("set_job_status", { p_job: jobId, p_status: status });
  if (error) return failed(dbMessage(error));

  revalidatePath("/staff");
  revalidatePath(`/staff/jobs/${jobId}`);
  revalidatePath(`/orders/${jobId}`);
  revalidatePath("/admin");
  revalidatePath(`/admin/jobs/${jobId}`);
  return done("Status updated.");
}
