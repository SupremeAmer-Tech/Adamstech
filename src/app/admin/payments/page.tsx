import type { Metadata } from "next";
import Link from "next/link";
import { confirmPayment } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { formatMoney } from "@/domain/money";
import { formatDateTime } from "@/lib/datetime";
import { signedUrls } from "@/lib/storage-server";
import { createClient } from "@/lib/supabase/server";
import type { Payment } from "@/types/database";

export const metadata: Metadata = { title: "Payments | Admin" };

export default async function AdminPaymentsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(100);
  const payments = (data ?? []) as Payment[];

  const invoiceIds = [...new Set(payments.map((p) => p.invoice_id))];
  const { data: invoiceData } = invoiceIds.length
    ? await supabase.from("invoices").select("id, number, job_id").in("id", invoiceIds)
    : { data: [] };
  const invoices = new Map(
    ((invoiceData ?? []) as { id: string; number: string; job_id: string }[]).map((row) => [row.id, row]),
  );
  const proofs = await signedUrls(
    supabase,
    "payment-proofs",
    payments.flatMap((p) => (p.proof_path ? [p.proof_path] : [])),
  );

  const waiting = payments.filter((p) => p.status === "pending" && p.method === "bank_transfer");
  const rest = payments.filter((p) => !waiting.includes(p));

  return (
    <div className="stack-lg">
      <h1 className="page-title">Payments</h1>

      <div className="stack">
        <h2>Transfers to confirm</h2>
        {waiting.length === 0 ? (
          <p className="empty">No transfers waiting.</p>
        ) : (
          waiting.map((payment) => {
            const invoice = invoices.get(payment.invoice_id);
            const proof = payment.proof_path ? proofs[payment.proof_path] : undefined;
            return (
              <div key={payment.id} className="card stack">
                <p>
                  <strong>{formatMoney(payment.amount_minor, payment.currency)}</strong>
                  {invoice ? (
                    <>
                      {" "}
                      for <Link href={`/admin/jobs/${invoice.job_id}`}>invoice {invoice.number}</Link>
                    </>
                  ) : null}
                  <span className="muted"> · {formatDateTime(payment.created_at)}</span>
                </p>
                <p>Reference: {payment.reference ?? "none given"}</p>
                {proof ? (
                  <a href={proof} target="_blank" rel="noopener noreferrer">
                    View proof of payment
                  </a>
                ) : (
                  <p className="muted">No proof uploaded.</p>
                )}
                <div className="cluster">
                  <ActionForm action={confirmPayment} submitLabel="Confirm payment" className="inline-form">
                    <input type="hidden" name="payment_id" value={payment.id} />
                    <input type="hidden" name="decision" value="confirm" />
                  </ActionForm>
                  <ActionForm action={confirmPayment} submitLabel="Reject" submitClassName="btn btn-danger" className="inline-form">
                    <input type="hidden" name="payment_id" value={payment.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <label className="field">
                      <span>Reason (the customer sees this)</span>
                      <input name="note" maxLength={500} />
                    </label>
                  </ActionForm>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="stack">
        <h2>History</h2>
        {rest.length === 0 ? (
          <p className="empty">No payments yet.</p>
        ) : (
          <div className="table-wrap card">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Invoice</th>
                  <th scope="col">Method</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {rest.map((payment) => {
                  const invoice = invoices.get(payment.invoice_id);
                  return (
                    <tr key={payment.id}>
                      <td>{formatDateTime(payment.created_at)}</td>
                      <td>
                        {invoice ? <Link href={`/admin/jobs/${invoice.job_id}`}>{invoice.number}</Link> : "-"}
                      </td>
                      <td>{payment.method === "online" ? "Paystack" : "Bank transfer"}</td>
                      <td>{payment.status}</td>
                      <td className="num">{formatMoney(payment.amount_minor, payment.currency)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
