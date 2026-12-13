import { NextResponse } from "next/server";
import { parseChargeSuccessEvent, verifyPaystackSignature } from "@/domain/paystack";
import { settleCharge } from "@/lib/payments";
import { hasPaystack, hasServiceRole, serverEnv } from "@/lib/server-env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Paystack tells us about payments here, even if the customer closes the page before coming back.
 * The signature proves the call is from Paystack. A non-2xx reply makes Paystack try again later.
 */
export async function POST(request: Request) {
  if (!hasPaystack || !hasServiceRole) return new NextResponse("Not configured", { status: 503 });

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  if (!verifyPaystackSignature(rawBody, signature, serverEnv.paystackSecretKey)) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  const charge = parseChargeSuccessEvent(rawBody);
  if (!charge) return new NextResponse("Ignored", { status: 200 });

  const outcome = await settleCharge(charge);
  if (outcome === "error") return new NextResponse("Try again", { status: 500 });
  return new NextResponse("OK", { status: 200 });
}
