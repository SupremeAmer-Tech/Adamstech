import type { Metadata } from "next";
import { markAllRead } from "@/actions/notifications";
import { ActionForm } from "@/components/ActionForm";
import { NotificationItem } from "@/components/NotificationItem";
import { formatDateTime } from "@/lib/datetime";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { AppNotification } from "@/types/database";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const viewer = await requirePage(null, "/notifications");
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", viewer.userId)
    .order("created_at", { ascending: false })
    .limit(100);
  const items = (data ?? []) as AppNotification[];
  const unread = items.filter((item) => item.read_at === null).length;

  return (
    <section className="page">
      <div className="shell page-narrow stack">
        <div className="cluster-between">
          <h1 className="page-title">Notifications</h1>
          {unread > 0 ? (
            <ActionForm
              action={markAllRead}
              submitLabel="Mark all as read"
              submitClassName="btn btn-quiet btn-small"
              className="inline-form"
            >
              <span className="visually-hidden">Mark every notification as read</span>
            </ActionForm>
          ) : null}
        </div>
        {items.length === 0 ? (
          <p className="empty">Nothing yet. We will tell you here when a plumber is assigned, a quote is ready and more.</p>
        ) : (
          <ul className="card link-list">
            {items.map((item) => (
              <NotificationItem
                key={item.id}
                id={item.id}
                title={item.title}
                body={item.body}
                when={formatDateTime(item.created_at)}
                unread={item.read_at === null}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
