import type { ReactNode } from "react";
import { AdminNav } from "@/components/AdminNav";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requirePage(["admin"], "/admin");
  const supabase = await createClient();

  const [jobs, inbox, payments, reviews] = await Promise.all([
    supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "received"),
    supabase.from("message_threads").select("client_id", { count: "exact", head: true }).eq("needs_reply", true),
    supabase
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("method", "bank_transfer"),
    // Before 004_home.sql has been run this query fails and the count shows as 0.
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <section className="page">
      <div className="admin-wrap admin-shell">
        <aside className="admin-side">
          <AdminNav counts={{ jobs: jobs.count ?? 0, inbox: inbox.count ?? 0, payments: payments.count ?? 0, reviews: reviews.count ?? 0 }} />
        </aside>
        <div className="admin-main">{children}</div>
      </div>
    </section>
  );
}
