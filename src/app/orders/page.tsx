import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { CATEGORY_LABELS } from "@/domain/orders";
import { formatDate } from "@/lib/format";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Job } from "@/types/database";

export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage() {
  const viewer = await requirePage(null, "/orders");
  const supabase = await createClient();
  const { data } = await supabase
    .from("jobs")
    .select("id, code, category, service, status, address, created_at")
    .eq("client_id", viewer.userId)
    .order("created_at", { ascending: false })
    .limit(100);
  const jobs = (data ?? []) as Pick<Job, "id" | "code" | "category" | "service" | "status" | "address" | "created_at">[];

  return (
    <section className="page">
      <div className="shell stack-lg">
        <div className="cluster-between">
          <h1 className="page-title">My orders</h1>
          <Link href="/orders/new" className="btn btn-primary">
            New request
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="card stack">
            <p>You have not placed any requests yet.</p>
            <div>
              <Link href="/orders/new" className="btn btn-primary">
                Place your first request
              </Link>
            </div>
          </div>
        ) : (
          <ul className="card link-list">
            {jobs.map((job) => (
              <li key={job.id}>
                <Link href={`/orders/${job.id}`}>
                  <span>
                    <strong>{job.service}</strong>
                    <br />
                    <span className="muted">
                      {job.code} · {CATEGORY_LABELS[job.category]} · {formatDate(job.created_at)}
                    </span>
                  </span>
                  <StatusBadge status={job.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
