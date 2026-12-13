"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/actions/util";
import { isJobStatus } from "@/domain/jobs";
import { isCurrency, validateItems } from "@/domain/money";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { authForAction } from "@/lib/session";

function refreshJob(jobId: string): void {
  revalidatePath("/admin");
  revalidatePath("/admin/jobs");
  revalidatePath(`/admin/jobs/${jobId}`);
  revalidatePath("/admin/payments");
  revalidatePath(`/orders/${jobId}`);
  revalidatePath(`/staff/jobs/${jobId}`);
  revalidatePath("/staff");
}

export async function assignJob(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const jobId = field(formData, "job_id");
  const staffId = field(formData, "staff_id");
  if (!isUuid(jobId)) return failed("Job not found.");
  if (!isUuid(staffId)) return failed("Choose a staff member.");

  const { error } = await auth.supabase.rpc("assign_job", { p_job: jobId, p_staff: staffId });
  if (error) return failed(dbMessage(error));

  refreshJob(jobId);
  return done("Job assigned. The staff member and the customer have been told.");
}

export async function adminSetJobStatus(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const jobId = field(formData, "job_id");
  const status = field(formData, "status");
  const note = field(formData, "note");
  if (!isUuid(jobId) || !isJobStatus(status)) return failed("That change is not valid.");
  if (note.length > 500) return failed("Keep the note under 500 characters.");

  const { error } = await auth.supabase.rpc("set_job_status", {
    p_job: jobId,
    p_status: status,
    p_note: note === "" ? null : note,
  });
  if (error) return failed(dbMessage(error));

  refreshJob(jobId);
  return done("Status updated.");
}

export async function saveAdminNote(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const jobId = field(formData, "job_id");
  const note = field(formData, "note");
  if (!isUuid(jobId)) return failed("Job not found.");
  if (note.length > 1000) return failed("Keep the note under 1000 characters.");

  const { error } =
    note === ""
      ? await auth.supabase.from("job_private_notes").delete().eq("job_id", jobId)
      : await auth.supabase
          .from("job_private_notes")
          .upsert({ job_id: jobId, note, updated_at: new Date().toISOString() }, { onConflict: "job_id" });
  if (error) return failed(dbMessage(error));

  revalidatePath(`/admin/jobs/${jobId}`);
  return done("Note saved.");
}

interface PricedLines {
  jobId: string;
  currency: string;
  items: ReturnType<typeof validateItems> & { ok: true };
  note: string | null;
}

/** Reads and checks the fields that quotes and invoices share. */
function readPricedLines(formData: FormData): PricedLines | string {
  const jobId = field(formData, "job_id");
  if (!isUuid(jobId)) return "Job not found.";

  const currency = field(formData, "currency");
  if (!isCurrency(currency)) return "Choose a currency.";

  let raw: unknown;
  try {
    raw = JSON.parse(field(formData, "items"));
  } catch {
    return "The items could not be read. Please try again.";
  }
  const items = validateItems(raw);
  if (!items.ok) return items.error;

  const note = field(formData, "note");
  if (note.length > 1000) return "Keep the note under 1000 characters.";

  return { jobId, currency, items, note: note === "" ? null : note };
}

export async function createQuote(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const lines = readPricedLines(formData);
  if (typeof lines === "string") return failed(lines);

  const { data: job } = await auth.supabase.from("jobs").select("id, status").eq("id", lines.jobId).maybeSingle();
  if (!job) return failed("Job not found.");
  if ((job as { status: string }).status === "cancelled") return failed("This job was cancelled.");

  const { data: created, error } = await auth.supabase
    .from("quotes")
    .insert({
      job_id: lines.jobId,
      currency: lines.currency,
      items: lines.items.items,
      total_minor: lines.items.total,
      note: lines.note,
      created_by: auth.userId,
    })
    .select("id")
    .single();
  if (error || !created) return failed(dbMessage(error));

  // Only after the new quote is saved, retire the older ones that were still waiting for an answer.
  await auth.supabase
    .from("quotes")
    .update({ status: "superseded" })
    .eq("job_id", lines.jobId)
    .eq("status", "sent")
    .neq("id", (created as { id: string }).id);

  refreshJob(lines.jobId);
  return done("Quote sent to the customer.");
}

/** An invoice without a quote, for walk-in work. */
export async function createInvoice(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const lines = readPricedLines(formData);
  if (typeof lines === "string") return failed(lines);

  const { data: job } = await auth.supabase.from("jobs").select("id, status").eq("id", lines.jobId).maybeSingle();
  if (!job) return failed("Job not found.");
  if ((job as { status: string }).status === "cancelled") return failed("This job was cancelled.");

  const { error } = await auth.supabase.from("invoices").insert({
    job_id: lines.jobId,
    currency: lines.currency,
    items: lines.items.items,
    total_minor: lines.items.total,
  });
  if (error) return failed(dbMessage(error));

  refreshJob(lines.jobId);
  return done("Invoice created. The customer can now pay it.");
}

export async function confirmPayment(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const paymentId = field(formData, "payment_id");
  const decision = field(formData, "decision");
  const note = field(formData, "note");
  if (!isUuid(paymentId)) return failed("Payment not found.");
  if (decision !== "confirm" && decision !== "reject") return failed("Choose to confirm or reject.");
  if (note.length > 500) return failed("Keep the note under 500 characters.");

  const { error } = await auth.supabase.rpc("confirm_payment", {
    p_payment: paymentId,
    p_confirm: decision === "confirm",
    p_note: note === "" ? null : note,
  });
  if (error) return failed(dbMessage(error));

  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/jobs", "layout");
  revalidatePath("/orders", "layout");
  return done(decision === "confirm" ? "Payment confirmed." : "Payment rejected. The customer has been told.");
}

export async function sendAdminMessage(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const clientId = field(formData, "client_id");
  const body = field(formData, "body");
  if (!isUuid(clientId)) return failed("Chat not found.");
  if (body.length < 1) return failed("Write a message first.");
  if (body.length > 2000) return failed("Keep the message under 2000 characters.");

  const { error } = await auth.supabase
    .from("messages")
    .insert({ client_id: clientId, sender: "admin", sender_id: auth.userId, body });
  if (error) return failed(dbMessage(error));

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/support");
  return done("Sent.");
}

export async function setUserRole(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const userId = field(formData, "user_id");
  const role = field(formData, "role");
  if (!isUuid(userId)) return failed("Person not found.");
  if (role !== "client" && role !== "staff" && role !== "admin") return failed("Choose a role.");
  if (userId === auth.userId) return failed("You cannot change your own role.");

  const { error } = await auth.supabase.rpc("set_user_role", { p_user: userId, p_role: role });
  if (error) return failed(dbMessage(error));

  revalidatePath("/admin/people");
  revalidatePath("/admin/jobs", "layout");
  return done("Role saved.");
}
