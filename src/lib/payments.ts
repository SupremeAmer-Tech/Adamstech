import "server-only";
import { coversInvoice, parseVerifyResponse, type Charge } from "@/domain/paystack";
import { serverEnv } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";

export type SettleOutcome = "paid" | "failed" | "pending" | "unknown" | "error";

interface PaymentRow {
  id: string;
  invoice_id: string;
  status: string;
  amount_minor: number | string;
  currency: string;
  reference: string;
}

/** The reference format makePaymentReference() produces. Anything else is not ours. */
export function isPaymentReference(value: string): boolean {
  return /^ATP-[A-F0-9]{10,40}$/.test(value);
}

/**
 * Settles one confirmed Paystack charge against our own record of the payment.
 * The amount and currency we expect come from our database, never from the request.
 */
export async function settleCharge(charge: Charge): Promise<SettleOutcome> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payments")
    .select("id, invoice_id, status, amount_minor, currency, reference")
    .eq("reference", charge.reference)
    .eq("method", "online")
    .maybeSingle();
  if (error) {
    console.error("Could not read the payment", error);
    return "error";
  }
  const payment = data as PaymentRow | null;
  if (!payment) return "unknown";
  if (payment.status === "confirmed") return "paid";

  const expected = { reference: payment.reference, amountMinor: Number(payment.amount_minor), currency: payment.currency };
  if (!coversInvoice(charge, expected)) {
    console.error("A Paystack charge did not match its payment", charge.reference);
    return "failed";
  }

  const { error: settleError } = await admin.rpc("settle_online_payment", {
    p_reference: charge.reference,
    p_amount_minor: charge.amount,
    p_currency: charge.currency,
  });
  if (settleError) {
    console.error("Could not settle the payment", settleError);
    return "error";
  }
  return "paid";
}

/** The job a payment belongs to, so the customer can be sent back to it. */
export async function jobIdForReference(reference: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data: payment } = await admin.from("payments").select("invoice_id").eq("reference", reference).maybeSingle();
  const invoiceId = (payment as { invoice_id: string } | null)?.invoice_id;
  if (!invoiceId) return null;
  const { data: invoice } = await admin.from("invoices").select("job_id").eq("id", invoiceId).maybeSingle();
  return (invoice as { job_id: string } | null)?.job_id ?? null;
}

/** Asks Paystack what happened to a payment, then settles it if it succeeded. */
export async function verifyAndSettle(reference: string): Promise<SettleOutcome> {
  if (!isPaymentReference(reference)) return "unknown";
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${serverEnv.paystackSecretKey}` },
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("Paystack verify failed with status", response.status);
      return "error";
    }
    const charge = parseVerifyResponse(await response.json());
    if (!charge) return "unknown";
    if (charge.status === "success") return await settleCharge(charge);
    if (charge.status === "failed" || charge.status === "abandoned" || charge.status === "reversed") return "failed";
    return "pending";
  } catch (error) {
    console.error("Paystack verify failed", error);
    return "error";
  }
}
