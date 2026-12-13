import type { Metadata } from "next";
import { sendClientMessage } from "@/actions/support";
import { ChatThread } from "@/components/ChatThread";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "@/types/database";

export const metadata: Metadata = { title: "Support chat" };

export default async function SupportPage() {
  const viewer = await requirePage(null, "/support");
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select("*")
    .eq("client_id", viewer.userId)
    .order("created_at", { ascending: true })
    .limit(200);

  return (
    <section className="page">
      <div className="shell page-narrow stack">
        <div>
          <h1 className="page-title">Support chat</h1>
          <p className="lede">
            Ask a question and our assistant answers straight away. For anything it cannot help with, our admin joins
            the chat.
          </p>
        </div>
        <ChatThread
          clientId={viewer.userId}
          viewer="client"
          initial={(data ?? []) as Message[]}
          send={sendClientMessage}
          emptyText="Say hello. Ask about our services, areas we cover, or an order you have placed."
          placeholder="Write your message"
        />
        <p className="hint">
          In an emergency, do not wait for chat. Call us. Our assistant is automated and may not always be right.
        </p>
      </div>
    </section>
  );
}
