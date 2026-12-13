"use server";

import { revalidatePath } from "next/cache";
import {
  buildSystemPrompt,
  handoverReply,
  isRateLimited,
  needsHuman,
  shouldAiReply,
  splitHandover,
  toModelMessages,
  type ChatMessage,
} from "@/domain/chat";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { askAssistant } from "@/lib/ai";
import { company } from "@/lib/company";
import { hasServiceRole } from "@/lib/server-env";
import { authForAction } from "@/lib/session";
import { getContact } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";

const FALLBACK =
  "Thanks for your message. I have passed it to our admin, who will reply here as soon as they can.";

/** Saves the AI's reply (or a fixed answer) as the assistant. Failure here must never lose the customer's message. */
async function saveAssistantReply(clientId: string, body: string, needsAdmin: boolean): Promise<void> {
  try {
    const { error } = await createAdminClient()
      .from("messages")
      .insert({ client_id: clientId, sender: "ai", sender_id: null, body, needs_admin: needsAdmin });
    if (error) console.error("Could not save the assistant reply", error);
  } catch (error) {
    console.error("Could not save the assistant reply", error);
  }
}

/** The customer writes to Adams Tech. The assistant answers unless a person must step in. */
export async function sendClientMessage(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction();
  if (!auth.ok) return failed(auth.error);

  const body = field(formData, "body");
  if (body.length < 1) return failed("Write a message first.");
  if (body.length > 2000) return failed("Keep the message under 2000 characters.");

  // A simple brake on spam: 20 messages in 10 minutes.
  const { data: recent } = await auth.supabase
    .from("messages")
    .select("created_at")
    .eq("client_id", auth.userId)
    .eq("sender", "client")
    .order("created_at", { ascending: false })
    .limit(25);
  const sentAt = ((recent ?? []) as { created_at: string }[]).map((row) => row.created_at);
  if (isRateLimited(sentAt, Date.now())) {
    return failed("You are sending messages very quickly. Please wait a few minutes.");
  }

  const { error } = await auth.supabase
    .from("messages")
    .insert({ client_id: auth.userId, sender: "client", sender_id: auth.userId, body });
  if (error) return failed(dbMessage(error));

  revalidatePath("/admin/inbox");
  revalidatePath("/admin");

  if (!hasServiceRole) return done("Sent.");

  try {
    const contact = await getContact();
    const reason = needsHuman(body);
    if (reason) {
      await saveAssistantReply(auth.userId, handoverReply(reason, contact.phone), true);
      return done("Sent.");
    }

    const admin = createAdminClient();
    const { data: lastAdmin } = await admin
      .from("messages")
      .select("created_at")
      .eq("client_id", auth.userId)
      .eq("sender", "admin")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const lastAdminAt = (lastAdmin as { created_at: string } | null)?.created_at ?? null;
    // While an admin is actively replying, the assistant stays quiet.
    if (!shouldAiReply(lastAdminAt, Date.now())) return done("Sent.");

    const [{ data: history }, { data: knowledge }] = await Promise.all([
      admin
        .from("messages")
        .select("sender, body, created_at")
        .eq("client_id", auth.userId)
        .order("created_at", { ascending: false })
        .limit(14),
      admin.from("ai_knowledge").select("title, content").order("created_at", { ascending: true }),
    ]);
    const chat = ((history ?? []) as ChatMessage[]).slice().reverse();

    const reply = await askAssistant({
      systemPrompt: buildSystemPrompt({
        companyName: company.name,
        base: company.base,
        phone: contact.phone,
        orderPath: "/orders/new",
        knowledge: (knowledge ?? []) as { title: string; content: string }[],
      }),
      messages: toModelMessages(chat),
    });

    if (reply === null) {
      await saveAssistantReply(auth.userId, FALLBACK, true);
    } else {
      const { text, handover } = splitHandover(reply);
      await saveAssistantReply(auth.userId, text.slice(0, 2000), handover);
    }
  } catch (problem) {
    console.error("The assistant step failed", problem);
    await saveAssistantReply(auth.userId, FALLBACK, true);
  }

  revalidatePath("/admin/inbox");
  return done("Sent.");
}
