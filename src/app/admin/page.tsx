import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { AutoRefresh } from "@/components/AutoRefresh";
import { DailyChart } from "@/components/VisitorCharts";
import { CATEGORY_LABELS } from "@/domain/orders";
import { changeLabel, readVisitorStats } from "@/domain/visits";
import { formatDateTime } from "@/lib/datetime";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Job, MessageThread } from "@/types/database";

export const metadata: Metadata = { title: "Admin" };

type JobRow = Pick<Job, "id" | "code" | "category" | "service" | "status" | "address" | "created_at">;

export default async function AdminPage() {
  const viewer = await requirePage(["admin"], "/admin");
  const supabase = await createClient();

  const [waiting, active, threads, staff, visitors] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, code, category, service, status, address, created_at")
      .eq("status", "received")
      .order("created_at", { ascending: true })
      .limit(20),
    supabase.from("jobs").select("id", { count: "exact", head: true }).in("status", ["assigned", "on_the_way", "working"]),
    supabase
      .from("message_threads")
      .select("*")
      .eq("needs_reply", true)
      .order("last_at", { ascending: false })
      .limit(5),
    supabase.from("profiles").select("availability").eq("role", "staff"),
    supabase.rpc("visitor_stats", { p_days: 7 }),
  ]);

  // Until 003_visitors.sql has been run, the visitor panel shows how to set it up.
  const visitorStats = visitors.error ? null : readVisitorStats(visitors.data);

  const unassigned = (waiting.data ?? []) as JobRow[];
  const needReply = (threads.data ?? []) as MessageThread[];
  const staffRows = (staff.data ?? []) as { availability: string }[];
  const free = staffRows.filter((s) => s.availability === "available").length;

  // Emergencies first, then oldest first.
  unassigned.sort((a, b) => Number(b.category === "emergency") - Number(a.category === "emergency"));

  return (
    <div className="stack-lg">
      <AutoRefresh seconds={60} />

      <div className="admin-head">
        <div>
          <h1 className="page-title">Welcome back{viewer.name ? `, ${viewer.name.split(" ")[0]}` : ""}</h1>
          <p className="lede">Here is what needs you today.</p>
        </div>
        <Link href="/admin/jobs" className="btn btn-primary btn-small">
          All jobs
        </Link>
      </div>

      <div className="stat-grid">
        <div className="card stat">
          <span className="stat-icon stat-icon-warm" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </span>
          <strong>{unassigned.length}</strong>
          <span>Waiting for a plumber</span>
        </div>
        <div className="card stat">
          <span className="stat-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a4 4 0 0 0 4.9 4.9l-9.5 9.5a2.1 2.1 0 0 1-3-3l9.5-9.5a4 4 0 0 0-1.9-1.9Z" />
            </svg>
          </span>
          <strong>{active.count ?? 0}</strong>
          <span>Jobs in progress</span>
        </div>
        <div className="card stat">
          <span className="stat-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5h16v11H9l-5 4Z" />
            </svg>
          </span>
          <strong>{needReply.length}</strong>
          <span>Chats need a reply</span>
        </div>
        <div className="card stat">
          <span className="stat-icon stat-icon-good" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="8" r="3.2" />
              <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
            </svg>
          </span>
          <strong>
            {free}/{staffRows.length}
          </strong>
          <span>Staff available</span>
        </div>
      </div>

      <section className="panel">
        <div className="cluster-between">
          <h2>Visitors this week</h2>
          <Link href="/admin/visitors">See everything</Link>
        </div>
        {visitorStats ? (
          <div className="panel-grid panel-grid-2">
            <div className="stat-grid">
              <div className="stat">
                <strong>
                  <span className="live-dot" aria-hidden="true" />
                  {visitorStats.live}
                </strong>
                <span>On the site now</span>
              </div>
              <div className="stat">
                <strong>{visitorStats.today.visitors}</strong>
                <span>
                  Today
                  {changeLabel(visitorStats.today.visitors, visitorStats.yesterday.visitors)
                    ? ` · ${changeLabel(visitorStats.today.visitors, visitorStats.yesterday.visitors)}`
                    : ""}
                </span>
              </div>
            </div>
            <DailyChart daily={visitorStats.daily} />
          </div>
        ) : (
          <p className="muted">
            Visitor statistics are not set up yet. Run <code>supabase/003_visitors.sql</code> in the Supabase SQL editor.
          </p>
        )}
      </section>

      <div className="stack">
        <h2>Waiting to be assigned</h2>
        {unassigned.length === 0 ? (
          <p className="empty">Nothing waiting. New requests appear here.</p>
        ) : (
          <ul className="card link-list">
            {unassigned.map((job) => (
              <li key={job.id}>
                <Link href={`/admin/jobs/${job.id}`}>
                  <span>
                    <strong>{job.service}</strong>
                    {job.category === "emergency" ? <span className="badge badge-emergency"> Emergency</span> : null}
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

      <div className="stack">
        <h2>Chats that need a reply</h2>
        {needReply.length === 0 ? (
          <p className="empty">All caught up.</p>
        ) : (
          <ul className="card link-list">
            {needReply.map((thread) => (
              <li key={thread.client_id}>
                <Link href={`/admin/inbox/${thread.client_id}`}>
                  <span>
                    <strong>{thread.full_name ?? thread.email ?? "Customer"}</strong>
                    <br />
                    <span className="muted">{thread.last_body.slice(0, 100)}</span>
                  </span>
                  <span className="muted">{formatDateTime(thread.last_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
