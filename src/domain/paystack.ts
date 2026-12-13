// Paystack helpers: webhook signature check, payment references, and reading Paystack's replies.
// Server only. Uses Node's crypto module.

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Paystack signs the raw webhook body with your secret key (HMAC SHA-512, hex). */
export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null | undefined,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  const expected = Buffer.from(createHmac("sha512", secret).update(rawBody).digest("hex"), "utf8");
  const given = Buffer.from(signature, "utf8");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function makePaymentReference(): string {
  return `ATP-${randomBytes(9).toString("hex").toUpperCase()}`;
}

export interface Charge {
  status: string;
  reference: string;
  amount: number;
  currency: string;
}

function readCharge(value: unknown): Charge | null {
  if (typeof value !== "object" || value === null) return null;
  const data = value as Record<string, unknown>;
  if (
    typeof data.status === "string" &&
    typeof data.reference === "string" &&
    typeof data.amount === "number" &&
    typeof data.currency === "string"
  ) {
    return { status: data.status, reference: data.reference, amount: data.amount, currency: data.currency };
  }
  return null;
}

/** Reads the reply of Paystack's "verify transaction" call. */
export function parseVerifyResponse(json: unknown): Charge | null {
  if (typeof json !== "object" || json === null) return null;
  const body = json as Record<string, unknown>;
  if (body.status !== true) return null;
  return readCharge(body.data);
}

/** Reads a webhook body. Returns the charge only for a successful charge event. */
export function parseChargeSuccessEvent(rawBody: string): Charge | null {
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (typeof json !== "object" || json === null) return null;
  const body = json as Record<string, unknown>;
  if (body.event !== "charge.success") return null;
  const charge = readCharge(body.data);
  return charge && charge.status === "success" ? charge : null;
}

/** A charge counts only when it succeeded, for this reference, and covers the invoice in the same currency. */
export function coversInvoice(
  charge: Charge,
  expected: { reference: string; amountMinor: number; currency: string },
): boolean {
  return (
    charge.status === "success" &&
    charge.reference === expected.reference &&
    charge.currency === expected.currency &&
    charge.amount >= expected.amountMinor
  );
}
