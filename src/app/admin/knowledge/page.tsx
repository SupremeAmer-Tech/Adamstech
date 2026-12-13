import type { Metadata } from "next";
import { addKnowledge, deleteKnowledge } from "@/actions/content";
import { ActionForm } from "@/components/ActionForm";
import { hasAi } from "@/lib/server-env";
import { createClient } from "@/lib/supabase/server";
import type { KnowledgeRow } from "@/types/database";

export const metadata: Metadata = { title: "AI knowledge | Admin" };

export default async function AdminKnowledgePage() {
  const supabase = await createClient();
  const { data } = await supabase.from("ai_knowledge").select("*").order("created_at", { ascending: true });
  const rows = (data ?? []) as KnowledgeRow[];

  return (
    <div className="stack-lg">
      <h1 className="page-title">AI knowledge</h1>
      <p className="muted">
        The support assistant answers only from what you write here. Add your services, areas, working hours, how
        payment works and anything customers often ask. Do not write prices unless you want the assistant to quote them.
      </p>
      {!hasAi ? (
        <div className="notice notice-warn">
          <p>
            The assistant is switched off because <code>AI_API_KEY</code> is not set. Until then, customers get a message
            saying the admin will reply.
          </p>
        </div>
      ) : null}

      <div className="card stack">
        <h2>Add information</h2>
        <ActionForm action={addKnowledge} submitLabel="Add" resetOnSuccess>
          <label className="field">
            <span>Title</span>
            <input name="title" maxLength={120} placeholder="Areas we cover" required />
          </label>
          <label className="field">
            <span>Information</span>
            <textarea name="content" rows={5} maxLength={4000} required />
          </label>
        </ActionForm>
      </div>

      <div className="stack">
        <h2>What the assistant knows</h2>
        {rows.length === 0 ? (
          <p className="empty">Nothing yet.</p>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="card stack">
              <div className="cluster-between">
                <h3>{row.title}</h3>
                <ActionForm
                  action={deleteKnowledge}
                  submitLabel="Remove"
                  submitClassName="btn btn-danger btn-small"
                  className="inline-form"
                  confirmText={`Remove "${row.title}"?`}
                >
                  <input type="hidden" name="id" value={row.id} />
                </ActionForm>
              </div>
              <p className="pre-line">{row.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
