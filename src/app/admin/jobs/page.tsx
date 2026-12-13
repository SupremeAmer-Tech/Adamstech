import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { JOB_STATUSES, STATUS_LABELS, isJobStatus } from "@/domain/jobs";
import { CATEGORY_LABELS } from "@/domain/orders";
import { formatDateTime } from "@/lib/datetime";
import { createClient } from "@/lib/supabase/server";
import type { Job } from "@/types/database";

export const metadata: Metadata = { title: "Jobs | Admin" };

type JobRow = Pick<Job, "id" | "code" | "category" | "service" | "status" | "address" | "created_at">;

export default async function AdminJobsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = status && isJobStatus(status) ? status : null;

  const supabase = await createClient();
  let query = supabase
    .from("jobs")
    .select("id, code, category, service, status, address, created_at")
    .order("created_at", { ascending: false })
    .limit(150);
  if (filter) query = query.eq("status", filter);
  const { data } = await query;
  const jobs = (data ?? []) as JobRow[];

  return (
    <div className="stack">
      <h1 className="page-title">Jobs</h1>
      <nav className="cluster" aria-label="Filter by status">
        <Link href="/admin/jobs" className={`btn btn-small ${filter ? "btn-quiet" : "btn-primary"}`}>
          All
        </Link>
        {JOB_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/admin/jobs?status=${value}`}
            className={`btn btn-small ${filter === value ? "btn-primary" : "btn-quiet"}`}
          >
            {STATUS_LABELS[value]}
          </Link>
        ))}
      </nav>
      {jobs.length === 0 ? (
        <p className="empty">No jobs here.</p>
      ) : (
        <ul className="card link-list">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/admin/jobs/${job.id}`}>
                <span>
                  <strong>{job.service}</strong>
                  <br />
                  <span className="muted">
                    {job.code} · {CATEGORY_LABELS[job.category]} · {formatDateTime(job.created_at)}
                  </span>
                  <br />
                  <span className="muted">{job.address}</span>
                </span>
                <StatusBadge status={job.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
