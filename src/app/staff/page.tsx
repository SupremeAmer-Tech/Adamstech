import type { Metadata } from "next";
import Link from "next/link";
import { setAvailability } from "@/actions/staff";
import { ActionForm } from "@/components/ActionForm";
import { StatusBadge } from "@/components/StatusBadge";
import { isOpen } from "@/domain/jobs";
import { CATEGORY_LABELS } from "@/domain/orders";
import { formatDateTime } from "@/lib/datetime";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Availability, Job } from "@/types/database";

export const metadata: Metadata = { title: "Staff" };

type JobRow = Pick<Job, "id" | "code" | "category" | "service" | "status" | "address" | "assigned_at" | "created_at">;

export default async function StaffPage() {
  const viewer = await requirePage(["staff", "admin"], "/staff");
  const supabase = await createClient();

  const [{ data: profile }, { data: jobData }] = await Promise.all([
    supabase.from("profiles").select("availability").eq("id", viewer.userId).maybeSingle(),
    supabase
      .from("jobs")
      .select("id, code, category, service, status, address, assigned_at, created_at")
      .eq("assigned_to", viewer.userId)
      .order("assigned_at", { ascending: false, nullsFirst: false })
      .limit(60),
  ]);
  const availability = ((profile as { availability: Availability } | null)?.availability ?? "available") as Availability;
  const jobs = (jobData ?? []) as JobRow[];
  const open = jobs.filter((job) => isOpen(job.status));
  const finished = jobs.filter((job) => !isOpen(job.status));

  return (
    <section className="page">
      <div className="shell page-narrow stack-lg">
        <div>
          <h1 className="page-title">Staff</h1>
          <p className="lede">{viewer.name ?? "Staff member"}</p>
        </div>

        <div className="card stack">
          <h2>Your availability</h2>
          <p className="muted">The admin sees this when choosing who to send.</p>
          <ActionForm action={setAvailability} submitLabel="Save">
            <div className="choice-row" role="radiogroup" aria-label="Availability">
              {(
                [
                  ["available", "Available"],
                  ["busy", "Busy"],
                  ["off_duty", "Off duty"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="choice">
                  <input type="radio" name="availability" value={value} defaultChecked={availability === value} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </ActionForm>
        </div>

        <div className="stack">
          <h2>Your jobs</h2>
          {open.length === 0 ? (
            <p className="empty">No jobs assigned to you right now. The admin will assign one and you will be notified.</p>
          ) : (
            <ul className="card link-list">
              {open.map((job) => (
                <JobItem key={job.id} job={job} />
              ))}
            </ul>
          )}
        </div>

        {finished.length > 0 ? (
          <div className="stack">
            <h2>Finished</h2>
            <ul className="card link-list">
              {finished.slice(0, 20).map((job) => (
                <JobItem key={job.id} job={job} />
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function JobItem({ job }: { job: JobRow }) {
  return (
    <li>
      <Link href={`/staff/jobs/${job.id}`}>
        <span>
          <strong>{job.service}</strong>
          <br />
          <span className="muted">
            {job.code} · {CATEGORY_LABELS[job.category]}
            {job.category === "emergency" ? " · URGENT" : ""} · {formatDateTime(job.assigned_at ?? job.created_at)}
          </span>
          <br />
          <span className="muted">{job.address}</span>
        </span>
        <StatusBadge status={job.status} />
      </Link>
    </li>
  );
}
