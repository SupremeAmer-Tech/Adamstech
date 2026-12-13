import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sendAdminMessage } from "@/actions/admin";
import { ChatThread } from "@/components/ChatThread";
import { isUuid } from "@/lib/is-uuid";
import { createClient } from "@/lib/supabase/server";
import type { Message, Profile } from "@/types/database";

export const metadata: Metadata = { title: "Chat | Admin" };

export default async function AdminThreadPage({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  if (!isUuid(clientId)) notFound();

  const supabase = await createClient();
  const [{ data: profileRow }, { data: messageRows }, { data: jobRows }] = await Promise.all([
    supabase.from("profiles").select("full_name, email, phone").eq("id", clientId).maybeSingle(),
    supabase.from("messages").select("*").eq("client_id", clientId).order("created_at", { ascending: true }).limit(200),
    supabase
      .from("jobs")
      .select("id, code, service, status")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);
  const profile = profileRow as Pick<Profile, "full_name" | "email" | "phone"> | null;
  if (!profile) notFound();
  const jobs = (jobRows ?? []) as { id: string; code: string; service: string; status: string }[];

  return (
    <div className="stack page-narrow">
      <p className="muted">
        <Link href="/admin/inbox">Inbox</Link> / {profile.full_name ?? profile.email ?? "Customer"}
      </p>
      <h1 className="page-title">{profile.full_name ?? "Customer"}</h1>
      <p className="muted">
        {profile.email}
        {profile.phone ? (
          <>
            {" · "}
            <a href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}>{profile.phone}</a>
          </>
        ) : null}
      </p>
      {jobs.length > 0 ? (
        <p>
          Jobs:{" "}
          {jobs.map((job, index) => (
            <span key={job.id}>
              {index > 0 ? ", " : ""}
              <Link href={`/admin/jobs/${job.id}`}>{job.code}</Link>
            </span>
          ))}
        </p>
      ) : null}
      <ChatThread
        clientId={clientId}
        viewer="admin"
        initial={(messageRows ?? []) as Message[]}
        send={sendAdminMessage}
        emptyText="No messages in this chat."
        placeholder="Write a reply"
      />
    </div>
  );
}
