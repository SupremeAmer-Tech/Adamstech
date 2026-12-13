import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminSetJobStatus, assignJob, confirmPayment, createInvoice, createQuote, saveAdminNote } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { ItemsTable } from "@/components/ItemsTable";
import { JobProgress } from "@/components/JobProgress";
import { PhotoGrid, type PhotoItem } from "@/components/PhotoGrid";
import { PhotoUploader } from "@/components/PhotoUploader";
import { QuoteForm } from "@/components/QuoteForm";
import { StatusBadge } from "@/components/StatusBadge";
import { TrackingMap } from "@/components/TrackingMap";
import { JOB_STATUSES, STATUS_LABELS, canTransition, isOpen, isTrackable } from "@/domain/jobs";
import { formatMoney } from "@/domain/money";
import { CATEGORY_LABELS } from "@/domain/orders";
import { formatDateTime } from "@/lib/datetime";
import { isUuid } from "@/lib/is-uuid";
import { requirePage } from "@/lib/session";
import { signedUrls } from "@/lib/storage-server";
import { createClient } from "@/lib/supabase/server";
import type { Invoice, Job, JobEvent, JobPhoto, Payment, Profile, Quote, StaffLocation } from "@/types/database";

export const metadata: Metadata = { title: "Job | Admin" };

const MAX_PHOTOS = 12;
type Person = Pick<Profile, "id" | "full_name" | "email" | "phone" | "availability">;

const AVAILABILITY_LABELS: Record<string, string> = {
  available: "Available",
  busy: "Busy",
  off_duty: "Off duty",
};

export default async function AdminJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const viewer = await requirePage(["admin"], `/admin/jobs/${id}`);

  const supabase = await createClient();
  const { data: jobRow } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
  const job = jobRow as Job | null;
  if (!job) notFound();

  const trackable = isTrackable(job.status);
  const [photosRes, eventsRes, quotesRes, invoicesRes, staffRes, clientRes, locationRes, noteRes] = await Promise.all([
    supabase.from("job_photos").select("*").eq("job_id", id).order("created_at", { ascending: true }),
    supabase.from("job_events").select("*").eq("job_id", id).order("created_at", { ascending: true }),
    supabase.from("quotes").select("*").eq("job_id", id).order("created_at", { ascending: false }),
    supabase.from("invoices").select("*").eq("job_id", id).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email, phone, availability").eq("role", "staff").order("full_name"),
    supabase.from("profiles").select("id, full_name, email, phone, availability").eq("id", job.client_id).maybeSingle(),
    trackable
      ? supabase.from("staff_locations").select("*").eq("job_id", id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("job_private_notes").select("note").eq("job_id", id).maybeSingle(),
  ]);
  const privateNote = (noteRes.data as { note: string } | null)?.note ?? "";

  const photos = (photosRes.data ?? []) as JobPhoto[];
  const events = (eventsRes.data ?? []) as JobEvent[];
  const quotes = (quotesRes.data ?? []) as Quote[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];
  const staff = (staffRes.data ?? []) as Person[];
  const client = clientRes.data as Person | null;
  const location = (locationRes.data as StaffLocation | null) ?? null;
  const assignee = staff.find((person) => person.id === job.assigned_to) ?? null;

  const invoiceIds = invoices.map((invoice) => invoice.id);
  const payments = invoiceIds.length
    ? (((await supabase.from("payments").select("*").in("invoice_id", invoiceIds).order("created_at", { ascending: false }))
        .data ?? []) as Payment[])
    : [];

  const [photoUrls, proofUrls] = await Promise.all([
    signedUrls(supabase, "job-photos", photos.map((p) => p.path)),
    signedUrls(
      supabase,
      "payment-proofs",
      payments.flatMap((p) => (p.proof_path ? [p.proof_path] : [])),
    ),
  ]);
  const photoItems: PhotoItem[] = photos.flatMap((p) =>
    photoUrls[p.path] ? [{ id: p.id, url: photoUrls[p.path], kind: p.kind }] : [],
  );

  const nextStatuses = JOB_STATUSES.filter((to) => to !== job.status && canTransition("admin", job.status, to));
  const pendingPayments = payments.filter((p) => p.status === "pending" && p.method === "bank_transfer");
  const hasLiveInvoice = invoices.some((i) => i.status !== "void");

  return (
    <div className="stack-lg">
      <div className="cluster-between">
        <div>
          <p className="muted">
            <Link href="/admin/jobs">Jobs</Link> / {job.code}
          </p>
          <h1 className="page-title">{job.service}</h1>
        </div>
        <StatusBadge status={job.status} />
      </div>

      {job.category === "emergency" && isOpen(job.status) ? (
        <div className="notice notice-warn">
          <p>
            <strong>Emergency request.</strong> Assign the nearest available plumber and call the customer.
          </p>
        </div>
      ) : null}

      <div className="grid-2">
        <div className="stack">
          <div className="card stack">
            <h2>The request</h2>
            <dl className="kv">
              <dt>Type</dt>
              <dd>{CATEGORY_LABELS[job.category]}</dd>
              <dt>Address</dt>
              <dd>{job.address}</dd>
              {job.landmark ? (
                <>
                  <dt>Landmark</dt>
                  <dd>{job.landmark}</dd>
                </>
              ) : null}
              {job.country ? (
                <>
                  <dt>Country</dt>
                  <dd>{job.country}</dd>
                </>
              ) : null}
              <dt>Placed</dt>
              <dd>{formatDateTime(job.created_at)}</dd>
              <dt>Customer</dt>
              <dd>
                {client?.full_name ?? "Customer"}
                {client?.phone ? (
                  <>
                    {" "}
                    · <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}>{client.phone}</a>
                  </>
                ) : null}
                {client?.email ? <span className="muted"> · {client.email}</span> : null}
              </dd>
            </dl>
            <p>{job.description}</p>
            <p>
              <Link href={`/admin/inbox/${job.client_id}`}>Open chat with this customer</Link>
            </p>
            <PhotoGrid photos={photoItems} />
            {photos.length < MAX_PHOTOS ? (
              <PhotoUploader
                jobId={job.id}
                userId={viewer.userId}
                kind="before"
                label="Add a photo"
                remaining={MAX_PHOTOS - photos.length}
              />
            ) : null}
          </div>

          <div className="card stack">
            <h2>Progress</h2>
            <JobProgress status={job.status} />
            {trackable ? (
              <TrackingMap
                jobId={job.id}
                job={{ lat: job.lat, lng: job.lng }}
                staffName={assignee?.full_name ?? null}
                initial={location}
              />
            ) : null}
          </div>
        </div>

        <div className="stack">
          {isOpen(job.status) ? (
            <div className="card stack">
              <h2>{job.assigned_to ? "Reassign" : "Assign to a plumber"}</h2>
              {assignee ? (
                <p>
                  Now with <strong>{assignee.full_name ?? assignee.email}</strong>.
                </p>
              ) : null}
              {staff.length === 0 ? (
                <p className="empty">
                  No staff yet. Open <Link href="/admin/people">People</Link> and give someone the staff role.
                </p>
              ) : (
                <ActionForm action={assignJob} submitLabel={job.assigned_to ? "Reassign" : "Assign"}>
                  <input type="hidden" name="job_id" value={job.id} />
                  <label className="field">
                    <span>Staff member</span>
                    <select name="staff_id" defaultValue="" required>
                      <option value="" disabled>
                        Choose a person
                      </option>
                      {staff.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.full_name ?? person.email ?? "Staff"} ({AVAILABILITY_LABELS[person.availability] ?? person.availability})
                        </option>
                      ))}
                    </select>
                  </label>
                </ActionForm>
              )}
            </div>
          ) : null}

          {nextStatuses.length > 0 ? (
            <div className="card stack">
              <h2>Change status</h2>
              <ActionForm action={adminSetJobStatus} submitLabel="Update status">
                <input type="hidden" name="job_id" value={job.id} />
                <label className="field">
                  <span>New status</span>
                  <select name="status" defaultValue={nextStatuses[0]}>
                    {nextStatuses.map((to) => (
                      <option key={to} value={to}>
                        {STATUS_LABELS[to]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Note (optional, the customer can see it)</span>
                  <input name="note" maxLength={500} />
                </label>
              </ActionForm>
            </div>
          ) : null}

          <div className="card stack">
            <h2>Private note</h2>
            <p className="muted">Shown to the assigned plumber, never to the customer.</p>
            <ActionForm action={saveAdminNote} submitLabel="Save note">
              <input type="hidden" name="job_id" value={job.id} />
              <label className="field">
                <span className="visually-hidden">Note</span>
                <textarea name="note" rows={3} maxLength={1000} defaultValue={privateNote} />
              </label>
            </ActionForm>
          </div>
        </div>
      </div>

      {pendingPayments.length > 0 ? (
        <div className="card stack">
          <h2>Transfers to confirm</h2>
          {pendingPayments.map((payment) => (
            <PaymentReview key={payment.id} payment={payment} proofUrl={payment.proof_path ? proofUrls[payment.proof_path] : undefined} />
          ))}
        </div>
      ) : null}

      <div className="card stack">
        <h2>Quotes</h2>
        {quotes.length === 0 ? <p className="muted">No quote sent yet.</p> : null}
        {quotes.map((quote) => (
          <div key={quote.id} className="stack">
            <p>
              <strong>{formatMoney(quote.total_minor, quote.currency)}</strong> · {quote.status} ·{" "}
              <span className="muted">{formatDateTime(quote.created_at)}</span>
            </p>
            <ItemsTable items={quote.items} currency={quote.currency} totalMinor={quote.total_minor} />
          </div>
        ))}
        {job.status !== "cancelled" ? (
          <>
            <h3>Send a new quote</h3>
            <QuoteForm jobId={job.id} action={createQuote} submitLabel="Send quote" withNote />
          </>
        ) : null}
      </div>

      <div className="card stack">
        <h2>Invoices</h2>
        {invoices.length === 0 ? <p className="muted">No invoice yet. One is made when the customer accepts a quote.</p> : null}
        {invoices.map((invoice) => (
          <div key={invoice.id} className="stack">
            <p>
              <strong>{invoice.number}</strong> · {formatMoney(invoice.total_minor, invoice.currency)} · {invoice.status.replace("_", " ")}
              {invoice.paid_at ? <span className="muted"> · paid {formatDateTime(invoice.paid_at)}</span> : null}
            </p>
            <ItemsTable items={invoice.items} currency={invoice.currency} totalMinor={invoice.total_minor} />
          </div>
        ))}
        {job.status !== "cancelled" && !hasLiveInvoice ? (
          <>
            <h3>Create an invoice without a quote</h3>
            <QuoteForm jobId={job.id} action={createInvoice} submitLabel="Create invoice" />
          </>
        ) : null}
      </div>

      <div className="card stack">
        <h2>History</h2>
        <ol className="timeline">
          {events.map((event) => (
            <li key={event.id}>
              <strong>{STATUS_LABELS[event.to_status]}</strong>
              <span className="muted"> · {formatDateTime(event.created_at)}</span>
              {event.note ? <p>{event.note}</p> : null}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function PaymentReview({ payment, proofUrl }: { payment: Payment; proofUrl: string | undefined }) {
  return (
    <div className="stack payment-review">
      <p>
        <strong>{formatMoney(payment.amount_minor, payment.currency)}</strong> · sent {formatDateTime(payment.created_at)}
      </p>
      <p>Reference: {payment.reference ?? "none given"}</p>
      {proofUrl ? (
        <a href={proofUrl} target="_blank" rel="noopener noreferrer">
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
}
