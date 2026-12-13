"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import type { FormState } from "@/lib/action";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/types/database";

interface Props {
  /** The client who owns this chat. */
  clientId: string;
  /** Who is looking: decides which side the bubbles sit on. */
  viewer: "client" | "admin";
  initial: Message[];
  /** Server action that saves a message. It receives `client_id` and `body`. */
  send: (previous: FormState, formData: FormData) => Promise<FormState>;
  emptyText?: string;
  placeholder?: string;
}

function byTime(a: Message, b: Message): number {
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
}

function whoLabel(message: Message, viewer: "client" | "admin"): string {
  if (message.sender === "ai") return "Assistant";
  if (message.sender === "admin") return viewer === "admin" ? "You" : "Adam's Tech team";
  return viewer === "client" ? "You" : "Customer";
}

function sideOf(message: Message, viewer: "client" | "admin"): "mine" | "theirs" {
  if (viewer === "client") return message.sender === "client" ? "mine" : "theirs";
  return message.sender === "admin" ? "mine" : "theirs";
}

/** A live chat. New messages arrive on their own; a slow refresh is the safety net. */
export function ChatThread({
  clientId,
  viewer,
  initial,
  send,
  emptyText = "No messages yet. Say hello.",
  placeholder = "Write a message",
}: Props) {
  const [messages, setMessages] = useState<Message[]>(initial);
  const [draft, setDraft] = useState("");
  const [state, dispatch, pending] = useActionState(send, null);
  const [, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);

  const merge = useCallback((incoming: Message[]) => {
    setMessages((previous) => {
      const byId = new Map(previous.map((m) => [m.id, m]));
      for (const message of incoming) byId.set(message.id, message);
      return [...byId.values()].sort(byTime);
    });
  }, []);

  const refetch = useCallback(async () => {
    const { data } = await createClient()
      .from("messages")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: true })
      .limit(200);
    if (data) merge(data as Message[]);
  }, [clientId, merge]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`chat-${clientId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `client_id=eq.${clientId}` },
        (payload) => merge([payload.new as Message]),
      )
      .subscribe();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refetch();
    }, 20_000);
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [clientId, merge, refetch]);

  useEffect(() => {
    if (state?.ok) {
      setDraft("");
      void refetch();
    }
  }, [state, refetch]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight });
  }, [messages.length, pending]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (body === "" || pending) return;
    const formData = new FormData();
    formData.set("client_id", clientId);
    formData.set("body", body);
    startTransition(() => dispatch(formData));
  }

  return (
    <div className="chat">
      <div className="chat-list" ref={listRef} role="log" aria-live="polite" aria-label="Messages">
        {messages.length === 0 ? <p className="empty">{emptyText}</p> : null}
        {messages.map((message) => (
          <div key={message.id} className={`bubble bubble-${sideOf(message, viewer)} bubble-${message.sender}`}>
            <p className="bubble-who">{whoLabel(message, viewer)}</p>
            <p className="bubble-body">{message.body}</p>
            <p className="bubble-time" suppressHydrationWarning>
              {new Date(message.created_at).toLocaleString("en-NG", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        ))}
        {pending ? <p className="chat-wait">Sending...</p> : null}
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <label htmlFor={`chat-input-${clientId}`} className="visually-hidden">
          Your message
        </label>
        <textarea
          id={`chat-input-${clientId}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={2}
          maxLength={2000}
          placeholder={placeholder}
          disabled={pending}
        />
        <button type="submit" className="btn btn-primary" disabled={pending || draft.trim() === ""}>
          Send
        </button>
      </form>
      {state && !state.ok ? (
        <p role="alert" className="form-error">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
