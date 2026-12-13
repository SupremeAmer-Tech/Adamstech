import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { createClient } from "@/lib/supabase/server";
import type { MessageThread } from "@/types/database";

export const metadata: Metadata = { title: "Inbox | Admin" };

export default async function AdminInboxPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("message_threads").select("*").order("last_at", { ascending: false }).limit(100);
  const threads = (data ?? []) as MessageThread[];

  return (
    <div className="stack">
      <h1 className="page-title">Inbox</h1>
      {threads.length === 0 ? (
        <p className="empty">No messages yet. Customer chats appear here.</p>
      ) : (
        <ul className="card link-list">
          {threads.map((thread) => (
            <li key={thread.client_id}>
              <Link href={`/admin/inbox/${thread.client_id}`}>
                <span>
                  <strong>{thread.full_name ?? thread.email ?? "Customer"}</strong>
                  {thread.needs_reply ? <span className="badge badge-emergency"> Needs reply</span> : null}
                  <br />
                  <span className="muted">
                    {thread.last_sender === "client" ? "" : thread.last_sender === "ai" ? "Assistant: " : "You: "}
                    {thread.last_body.slice(0, 120)}
                  </span>
                </span>
                <span className="muted">{formatDateTime(thread.last_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
