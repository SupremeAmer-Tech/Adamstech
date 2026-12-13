import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { isPaymentReference, jobIdForReference, verifyAndSettle } from "@/lib/payments";
import { hasPaystack, hasServiceRole } from "@/lib/server-env";

export const dynamic = "force-dynamic";

/** Paystack sends the customer back here after paying. We confirm with Paystack before saying it worked. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const back = (path: string) => NextResponse.redirect(new URL(path, env.siteUrl));

  if (!hasPaystack || !hasServiceRole || !isPaymentReference(reference)) return back("/orders");

  const [outcome, jobId] = await Promise.all([verifyAndSettle(reference), jobIdForReference(reference)]);
  const target = jobId ? `/orders/${jobId}` : "/orders";

  if (outcome === "paid") return back(`${target}?paid=1`);
  if (outcome === "pending" || outcome === "error") return back(`${target}?payment=pending`);
  return back(`${target}?payment=failed`);
}
