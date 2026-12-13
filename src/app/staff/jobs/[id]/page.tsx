import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { setJobStatus } from "@/actions/staff";
import { ActionForm } from "@/components/ActionForm";
import { JobProgress } from "@/components/JobProgress";
import { LocationSharer } from "@/components/LocationSharer";
import { PhotoGrid, type PhotoItem } from "@/components/PhotoGrid";
import { PhotoUploader } from "@/components/PhotoUploader";
import { StatusBadge } from "@/components/StatusBadge";
import { directionsUrl } from "@/domain/geo";
import { STATUS_LABELS, isOpen, isTrackable, nextStaffStatus } from "@/domain/jobs";
import { CATEGORY_LABELS } from "@/domain/orders";
import { formatDateTime } from "@/lib/datetime";
import { isUuid } from "@/lib/is-uuid";
import { requirePage } from "@/lib/session";
import { signedUrls } from "@/lib/storage-server";
import { createClient } from "@/lib/supabase/server";
import type { Job, JobPhoto } from "@/types/database";

export const metadata: Metadata = { title: "Job" };

const MAX_PHOTOS = 12;

const ACTION_LABELS: Partial<Record<string, string>> = {
  on_the_way: "I am on my way",
  working: "I have started work",
  done: "Mark the job as done",
};

export default async function StaffJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const viewer = await requirePage(["staff", "admin"], `/staff/jobs/${id}`);
  if (viewer.role === "admin") redirect(`/admin/jobs/${id}`);

  const supabase = await createClient();
  const { data } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
  const job = data as Job | null;
  if (!job || job.assigned_to !== viewer.userId) notFound();

  const [photosRes, clientRes, noteRes] = await Promise.all([
    supabase.from("job_photos").select("*").eq("job_id", id).order("created_at", { ascending: true }),
    supabase.rpc("job_client", { p_job: id }),
    supabase.from("job_private_notes").select("note").eq("job_id", id).maybeSingle(),
  ]);
  const adminNote = (noteRes.data as { note: string } | null)?.note ?? null;
  const photos = (photosRes.data ?? []) as JobPhoto[];
  const client = ((clientRes.data ?? []) as { full_name: string | null; phone: string | null }[])[0] ?? null;
  const urls = await signedUrls(supabase, "job-photos", photos.map((p) => p.path));
  const items: PhotoItem[] = photos.flatMap((p) => (urls[p.path] ? [{ id: p.id, url: urls[p.path], kind: p.kind }] : []));

  const next = nextStaffStatus(job.status);
  const open = isOpen(job.status);
  const point = { lat: job.lat, lng: job.lng };

  return (
    <section className="page">
      <div className="shell page-narrow stack-lg">
        <div className="cluster-between">
          <div>
            <p className="muted">
              <Link href="/staff">Staff</Link> / {job.code}
            </p>
            <h1 className="page-title">{job.service}</h1>
          </div>
          <StatusBadge status={job.status} />
        </div>

        {job.category === "emergency" && open ? (
          <div className="notice notice-warn">
            <p>
              <strong>Emergency.</strong> Go as soon as you can.
            </p>
          </div>
        ) : null}

        <div className="card stack">
          <JobProgress status={job.status} />
          {next ? (
            <ActionForm action={setJobStatus} submitLabel={ACTION_LABELS[next] ?? `Set to ${STATUS_LABELS[next]}`}>
              <input type="hidden" name="job_id" value={job.id} />
              <input type="hidden" name="status" value={next} />
            </ActionForm>
          ) : null}
        </div>

        {isTrackable(job.status) ? (
          <div className="card stack">
            <h2>Share your location</h2>
            <LocationSharer jobId={job.id} />
          </div>
        ) : null}

        <div className="card stack">
          <h2>The job</h2>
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
            <dt>Customer</dt>
            <dd>
              {client?.full_name ?? "Customer"}
              {client?.phone ? (
                <>
                  {" "}
                  · <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}>{client.phone}</a>
                </>
              ) : null}
            </dd>
            <dt>Assigned</dt>
            <dd>{job.assigned_at ? formatDateTime(job.assigned_at) : "-"}</dd>
          </dl>
          <p>{job.description}</p>
          {adminNote ? (
            <p className="notice">
              <strong>Note from the admin:</strong> {adminNote}
            </p>
          ) : null}
          <div>
            <a href={directionsUrl(point)} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
              Get directions in Google Maps
            </a>
          </div>
        </div>

        <div className="card stack">
          <h2>Photos</h2>
          <PhotoGrid photos={items} />
          {open && photos.length < MAX_PHOTOS ? (
            <div className="cluster">
              <PhotoUploader
                jobId={job.id}
                userId={viewer.userId}
                kind="before"
                label="Add before photos"
                remaining={MAX_PHOTOS - photos.length}
              />
              <PhotoUploader
                jobId={job.id}
                userId={viewer.userId}
                kind="after"
                label="Add after photos"
                remaining={MAX_PHOTOS - photos.length}
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
