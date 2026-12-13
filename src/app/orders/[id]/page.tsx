import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cancelJob } from "@/actions/orders";
import { respondQuote, startOnlinePayment } from "@/actions/billing";
import { ActionForm } from "@/components/ActionForm";
import { BankTransferForm } from "@/components/BankTransferForm";
import { ItemsTable } from "@/components/ItemsTable";
import { JobProgress } from "@/components/JobProgress";
import { PhotoGrid, type PhotoItem } from "@/components/PhotoGrid";
import { PhotoUploader } from "@/components/PhotoUploader";
import { ReviewChat } from "@/components/ReviewChat";
import { StatusBadge } from "@/components/StatusBadge";
import { TrackingMap } from "@/components/TrackingMap";
import { STATUS_LABELS, isOpen, isTrackable } from "@/domain/jobs";
import { formatMoney } from "@/domain/money";
import { CATEGORY_LABELS } from "@/domain/orders";
import { formatDateTime } from "@/lib/datetime";
import { isUuid } from "@/lib/is-uuid";
import { hasPaystack } from "@/lib/server-env";
import { requirePage } from "@/lib/session";
import { getContact, getPaymentSettings } from "@/lib/settings";
import { signedUrls } from "@/lib/storage-server";
import { createClient } from "@/lib/supabase/server";
import type {
  Invoice,
  Job,
  JobEvent,
  JobPhoto,
  Payment,
  Quote,
  StaffLocation,
} from "@/types/database";

export const metadata: Metadata = { title: "Your order" };

const MAX_PHOTOS = 12;

interface StaffInfo {
  full_name: string | null;
  phone: string | null;
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string; photos?: string; paid?: string; payment?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  if (!isUuid(id)) notFound();

  const viewer = await requirePage(null, `/orders/${id}`);
  if (viewer.role === "admin") redirect(`/admin/jobs/${id}`);
  if (viewer.role === "staff") {
    // A staff member who is also the customer of this job still sees it here.
    const probe = await (await createClient()).from("jobs").select("client_id").eq("id", id).maybeSingle();
    if ((probe.data as { client_id: string } | null)?.client_id !== viewer.userId) redirect(`/staff/jobs/${id}`);
  }

  const supabase = await createClient();
  const { data: jobRow } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
  const job = jobRow as Job | null;
  if (!job || job.client_id !== viewer.userId) notFound();

  const trackable = isTrackable(job.status);
  const [photosRes, eventsRes, quotesRes, invoicesRes, staffRes, locationRes, reviewRes, contact] = await Promise.all([
    supabase.from("job_photos").select("*").eq("job_id", id).order("created_at", { ascending: true }),
    supabase.from("job_events").select("*").eq("job_id", id).order("created_at", { ascending: true }),
    supabase.from("quotes").select("*").eq("job_id", id).order("created_at", { ascending: false }),
    supabase.from("invoices").select("*").eq("job_id", id).order("created_at", { ascending: false }),
    supabase.rpc("assigned_staff", { p_job: id }),
    trackable
      ? supabase.from("staff_locations").select("*").eq("job_id", id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("reviews").select("id").eq("job_id", id).maybeSingle(),
    getContact(),
  ]);

  const photos = (photosRes.data ?? []) as JobPhoto[];
  const events = (eventsRes.data ?? []) as JobEvent[];
  const quotes = (quotesRes.data ?? []) as Quote[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];
  const staff = ((staffRes.data ?? []) as StaffInfo[])[0] ?? null;
  const location = (locationRes.data as StaffLocation | null) ?? null;
  const reviewed = Boolean(reviewRes.data);

  const urls = await signedUrls(supabase, "job-photos", photos.map((p) => p.path));
  const photoItems: PhotoItem[] = photos.flatMap((p) => (urls[p.path] ? [{ id: p.id, url: urls[p.path], kind: p.kind }] : []));

  const waitingQuote = quotes.find((q) => q.status === "sent") ?? null;
  const activeInvoice = invoices.find((i) => i.status !== "void") ?? null;
  const payments: Payment[] = activeInvoice
    ? (((await supabase.from("payments").select("*").eq("invoice_id", activeInvoice.id).order("created_at", { ascending: false })).data ?? []) as Payment[])
    : [];
  const bank = activeInvoice && activeInvoice.status === "unpaid" ? await getPaymentSettings() : null;
  const lastRejected = payments.find((p) => p.status === "rejected") ?? null;

  const canCancel = job.status === "received" || job.status === "assigned";
  const point = { lat: job.lat, lng: job.lng };

  return (
    <section className="page">
      <div className="shell stack-lg">
        <div className="cluster-between">
          <div>
            <p className="muted">
              <Link href="/orders">My orders</Link> / {job.code}
            </p>
            <h1 className="page-title">{job.service}</h1>
          </div>
          <StatusBadge status={job.status} />
        </div>

        {query.placed ? (
          <div className="notice" role="status">
            <p>
              <strong>Request received.</strong> Our admin will assign a plumber shortly and you will get a notification.
              {query.photos === "failed" ? " Some photos could not be uploaded. You can add them below." : ""}
            </p>
          </div>
        ) : null}
        {query.paid ? (
          <div className="notice" role="status">
            <p>
              <strong>Payment received.</strong> Thank you.
            </p>
          </div>
        ) : null}
        {query.payment === "pending" ? (
          <div className="notice" role="status">
            <p>We are still waiting for Paystack to confirm your payment. This page updates when it does.</p>
          </div>
        ) : null}
        {query.payment === "failed" ? (
          <div className="notice notice-warn" role="alert">
            <p>Your payment did not go through and you were not charged. You can try again or pay by bank transfer.</p>
          </div>
        ) : null}

        {job.category === "emergency" && isOpen(job.status) && contact.phone ? (
          <div className="notice notice-warn">
            <p>
              This is an emergency request. For the fastest help you can also <a href={`tel:${contact.phone}`}>call us on {contact.phone}</a>.
            </p>
          </div>
        ) : null}

        <div className="card stack">
          <JobProgress status={job.status} />
          {staff ? (
            <p>
              <strong>{staff.full_name ?? "Your plumber"}</strong> is assigned to your job.
              {staff.phone ? (
                <>
                  {" "}
                  <a href={`tel:${staff.phone.replace(/[^\d+]/g, "")}`}>Call {staff.phone}</a>
                </>
              ) : null}
            </p>
          ) : job.status === "received" ? (
            <p className="muted">Waiting for the admin to assign a plumber.</p>
          ) : null}
        </div>

        {trackable ? (
          <div className="card stack">
            <h2>Where is your plumber?</h2>
            <TrackingMap jobId={job.id} job={point} staffName={staff?.full_name ?? null} initial={location} />
          </div>
        ) : null}

        {waitingQuote ? (
          <div className="card stack">
            <h2>Quote for your approval</h2>
            <ItemsTable items={waitingQuote.items} currency={waitingQuote.currency} totalMinor={waitingQuote.total_minor} />
            {waitingQuote.note ? <p>{waitingQuote.note}</p> : null}
            <div className="cluster">
              <ActionForm action={respondQuote} submitLabel="Accept quote" className="inline-form">
                <input type="hidden" name="quote_id" value={waitingQuote.id} />
                <input type="hidden" name="accept" value="1" />
              </ActionForm>
              <ActionForm
                action={respondQuote}
                submitLabel="Decline"
                submitClassName="btn btn-quiet"
                className="inline-form"
                confirmText="Decline this quote?"
              >
                <input type="hidden" name="quote_id" value={waitingQuote.id} />
                <input type="hidden" name="accept" value="0" />
              </ActionForm>
            </div>
          </div>
        ) : null}

        {activeInvoice ? (
          <div className="card stack">
            <div className="cluster-between">
              <h2>Invoice {activeInvoice.number}</h2>
              <span className={`badge badge-inv-${activeInvoice.status}`}>
                {activeInvoice.status === "unpaid"
                  ? "Unpaid"
                  : activeInvoice.status === "pending_confirmation"
                    ? "Confirming payment"
                    : "Paid"}
              </span>
            </div>
            <ItemsTable items={activeInvoice.items} currency={activeInvoice.currency} totalMinor={activeInvoice.total_minor} />

            {activeInvoice.status === "unpaid" ? (
              <div className="stack">
                {lastRejected ? (
                  <p role="alert" className="form-error">
                    Your last transfer could not be confirmed{lastRejected.note ? `: ${lastRejected.note}` : "."}
                  </p>
                ) : null}
                <div className="grid-2">
                  <div className="stack">
                    <h3>Pay by bank transfer</h3>
                    {bank && (bank.account_number || bank.account_name) ? (
                      <dl className="kv">
                        <dt>Bank</dt>
                        <dd>{bank.bank_name ?? "-"}</dd>
                        <dt>Account name</dt>
                        <dd>{bank.account_name ?? "-"}</dd>
                        <dt>Account number</dt>
                        <dd>
                          <strong>{bank.account_number ?? "-"}</strong>
                        </dd>
                        <dt>Amount</dt>
                        <dd>{formatMoney(activeInvoice.total_minor, activeInvoice.currency)}</dd>
                      </dl>
                    ) : (
                      <p className="muted">Bank details have not been added yet. Please contact us.</p>
                    )}
                    {bank?.instructions ? <p className="hint">{bank.instructions}</p> : null}
                    <BankTransferForm invoiceId={activeInvoice.id} userId={viewer.userId} />
                  </div>
                  {hasPaystack ? (
                    <div className="stack">
                      <h3>Pay online</h3>
                      <p className="muted">Card, bank or USSD through Paystack. You will return here when done.</p>
                      <ActionForm
                        action={startOnlinePayment}
                        submitLabel={`Pay ${formatMoney(activeInvoice.total_minor, activeInvoice.currency)}`}
                        pendingLabel="Opening Paystack..."
                      >
                        <input type="hidden" name="invoice_id" value={activeInvoice.id} />
                      </ActionForm>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
            {activeInvoice.status === "pending_confirmation" ? (
              <p className="muted">We received your payment details and are confirming them. You will be notified.</p>
            ) : null}
            {activeInvoice.status === "paid" && activeInvoice.paid_at ? (
              <p className="muted">Paid on {formatDateTime(activeInvoice.paid_at)}.</p>
            ) : null}
          </div>
        ) : null}

        {job.status === "done" && !reviewed ? (
          <div className="card stack">
            <h2>Rate our service</h2>
            <ReviewChat jobId={job.id} />
          </div>
        ) : null}
        {job.status === "done" && reviewed ? (
          <p className="muted">Thank you for reviewing this job.</p>
        ) : null}

        <div className="card stack">
          <h2>Details</h2>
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
            <dt>Placed</dt>
            <dd>{formatDateTime(job.created_at)}</dd>
          </dl>
          <p>{job.description}</p>
          <PhotoGrid photos={photoItems} />
          {isOpen(job.status) && photos.length < MAX_PHOTOS ? (
            <PhotoUploader
              jobId={job.id}
              userId={viewer.userId}
              kind="request"
              label="Add photos"
              remaining={MAX_PHOTOS - photos.length}
            />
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

        <div className="cluster">
          <Link href="/support" className="btn btn-quiet">
            Message us about this job
          </Link>
          {canCancel ? (
            <ActionForm
              action={cancelJob}
              submitLabel="Cancel request"
              submitClassName="btn btn-danger"
              className="inline-form"
              confirmText="Cancel this request?"
            >
              <input type="hidden" name="job_id" value={job.id} />
            </ActionForm>
          ) : null}
        </div>
      </div>
    </section>
  );
}
