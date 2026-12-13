import type { Metadata } from "next";
import { deleteTeamMember, saveTeamMember } from "@/actions/content";
import { ActionForm } from "@/components/ActionForm";
import { ImageField } from "@/components/ImageField";
import { getTeam } from "@/lib/data";

export const metadata: Metadata = { title: "Team | Admin" };

export default async function AdminTeamPage() {
  const team = await getTeam();

  return (
    <div className="stack-lg">
      <h1 className="page-title">Team</h1>
      <div className="card stack">
        <h2>Add a person to the About page</h2>
        <p className="muted">For example the CEO, managing director, admin and your plumbers, each with a short history.</p>
        <ActionForm action={saveTeamMember} submitLabel="Add person" resetOnSuccess>
          <label className="field">
            <span>Name</span>
            <input name="name" maxLength={100} required />
          </label>
          <label className="field">
            <span>Role</span>
            <input name="job_title" maxLength={100} placeholder="Managing Director" required />
          </label>
          <label className="field">
            <span>Short history (optional)</span>
            <textarea name="bio" rows={4} maxLength={1500} />
          </label>
          <label className="field">
            <span>Order on the page (0 shows first)</span>
            <input name="sort_order" inputMode="numeric" defaultValue="0" />
          </label>
          <ImageField name="photo_url" label="Photo" />
        </ActionForm>
      </div>

      <div className="stack">
        <h2>On the About page</h2>
        {team.length === 0 ? (
          <p className="empty">Nobody added yet.</p>
        ) : (
          <ul className="card link-list">
            {team.map((member) => (
              <li key={member.id}>
                <div className="row-link">
                  <span>
                    <strong>{member.name}</strong>
                    <br />
                    <span className="muted">{member.job_title}</span>
                  </span>
                  <ActionForm
                    action={deleteTeamMember}
                    submitLabel="Remove"
                    submitClassName="btn btn-danger btn-small"
                    className="inline-form"
                    confirmText={`Remove ${member.name}?`}
                  >
                    <input type="hidden" name="id" value={member.id} />
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
