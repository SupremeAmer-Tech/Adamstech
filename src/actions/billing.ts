"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { makePaymentReference } from "@/domain/paystack";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { env } from "@/lib/env";
import { isUuid } from "@/lib/is-uuid";
import { hasPaystack, hasServiceRole, serverEnv } from "@/lib/server-env";
import { authForAction } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

function refreshOrderPages(): void {
  revalidatePath("/orders/[id]", "page");
  revalidatePath("/orders");
}

/** The customer accepts or declines a quote. Accepting creates the invoice. */
export async function respondQuote(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const quoteId = field(formData, "quote_id");
  const answer = field(formData, "accept");
  if (!isUuid(quoteId) || (answer !== "1" && answer !== "0")) {
    return failed("That quote could not be found.");
  }
  const accept = answer === "1";

  const { error } = await auth.supabase.rpc("respond_quote", { p_quote: quoteId, p_accept: accept });
  if (error) return failed(dbMessage(error));

  refreshOrderPages();
  return done(accept ? "Quote accepted. Your invoice is ready below." : "Quote declined.");
}

/** The customer says they paid by bank transfer, with a reference and/or a photo of the receipt. */
export async function submitBankTransfer(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const invoiceId = field(formData, "invoice_id");
  const reference = field(formData, "reference");
  const proofPath = field(formData, "proof_path");

  if (!isUuid(invoiceId)) return failed("That invoice could not be found.");
  if (reference.length > 100) return failed("Keep the transfer reference under 100 characters.");
  if (reference === "" && proofPath === "") {
    return failed("Add your transfer reference or upload your proof of payment.");
  }
  // The receipt must sit in the customer's own folder of the private bucket.
  if (
    proofPath !== "" &&
    (!proofPath.startsWith(`${auth.userId}/`) || proofPath.length > 200 || proofPath.includes(".."))
  ) {
    return failed("That proof of payment could not be used. Please upload it again.");
  }

  const { error } = await auth.supabase.rpc("submit_bank_transfer", {
    p_invoice: invoiceId,
    p_reference: reference === "" ? null : reference,
    p_proof_path: proofPath === "" ? null : proofPath,
  });
  if (error) return failed(dbMessage(error));

  refreshOrderPages();
  return done("Thank you. We will confirm your transfer shortly.");
}

function readAuthorizationUrl(json: unknown): string | null {
  if (typeof json !== "object" || json === null) return null;
  const data = (json as Record<string, unknown>).data;
  if (typeof data !== "object" || data === null) return null;
  const url = (data as Record<string, unknown>).authorization_url;
  if (typeof url !== "string") return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && (parsed.hostname === "paystack.com" || parsed.hostname.endsWith(".paystack.com")) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Starts a Paystack payment for an unpaid invoice, then sends the customer to Paystack's page. */
export async function startOnlinePayment(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);
  if (!hasPaystack || !hasServiceRole) return failed("Online payment is not available right now. Please pay by bank transfer.");

  const invoiceId = field(formData, "invoice_id");
  if (!isUuid(invoiceId)) return failed("That invoice could not be found.");

  const { data: invoiceRow } = await auth.supabase
    .from("invoices")
    .select("id, job_id, currency, total_minor, status")
    .eq("id", invoiceId)
    .maybeSingle();
  const invoice = invoiceRow as
    | { id: string; job_id: string; currency: string; total_minor: number; status: string }
    | null;
  if (!invoice) return failed("That invoice could not be found.");
  if (invoice.status !== "unpaid") return failed("This invoice cannot take a payment right now.");

  // Only the customer who owns the job may pay it online.
  const { data: jobRow } = await auth.supabase.from("jobs").select("client_id").eq("id", invoice.job_id).maybeSingle();
  if ((jobRow as { client_id: string } | null)?.client_id !== auth.userId) {
    return failed("That invoice could not be found.");
  }

  const { data: profileRow } = await auth.supabase.from("profiles").select("email").eq("id", auth.userId).maybeSingle();
  let email = (profileRow as { email: string | null } | null)?.email ?? null;
  if (!email) {
    const { data: userData } = await auth.supabase.auth.getUser();
    email = userData.user?.email ?? null;
  }
  if (!email) return failed("Your account has no email address, which Paystack needs. Please pay by bank transfer.");

  const admin = createAdminClient();
  const reference = makePaymentReference();
  const { data: paymentRow, error: insertError } = await admin
    .from("payments")
    .insert({
      invoice_id: invoice.id,
      client_id: auth.userId,
      method: "online",
      amount_minor: invoice.total_minor,
      currency: invoice.currency,
      status: "pending",
      reference,
    })
    .select("id")
    .single();
  if (insertError || !paymentRow) {
    console.error("Could not record the online payment", insertError);
    return failed("We could not start the payment. Please try again.");
  }
  const paymentId = (paymentRow as { id: string }).id;

  let authorizationUrl: string | null = null;
  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serverEnv.paystackSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: invoice.total_minor,
        currency: invoice.currency,
        reference,
        callback_url: `${env.siteUrl}/payments/callback`,
        metadata: { job_id: invoice.job_id, invoice_id: invoice.id },
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (response.ok) authorizationUrl = readAuthorizationUrl(await response.json());
    else console.error("Paystack initialize failed with status", response.status);
  } catch (error) {
    console.error("Paystack initialize failed", error);
  }

  if (!authorizationUrl) {
    // Nothing was charged, so remove the unused attempt.
    await admin.from("payments").delete().eq("id", paymentId);
    return failed("We could not reach Paystack. Please try again or pay by bank transfer.");
  }

  redirect(authorizationUrl);
}
