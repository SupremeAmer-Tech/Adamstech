import type { Metadata } from "next";
import { setUserRole } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export const metadata: Metadata = { title: "People | Admin" };

type Person = Pick<Profile, "id" | "full_name" | "email" | "phone" | "role" | "availability">;

export default async function AdminPeoplePage() {
  const viewer = await requirePage(["admin"], "/admin/people");
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, role, availability")
    .order("role")
    .order("full_name")
    .limit(300);
  const people = (data ?? []) as Person[];

  return (
    <div className="stack">
      <h1 className="page-title">People</h1>
      <p className="muted">
        Everyone who has signed in. Give your plumbers the Staff role so they can be assigned jobs. Be careful with the
        Admin role: admins can see everything.
      </p>
      <ul className="card link-list">
        {people.map((person) => (
          <li key={person.id}>
            <div className="row-link person-row">
              <span>
                <strong>{person.full_name ?? "No name"}</strong>
                <br />
                <span className="muted">
                  {person.email ?? "no email"}
                  {person.phone ? ` · ${person.phone}` : ""}
                  {person.role === "staff" ? ` · ${person.availability.replace("_", " ")}` : ""}
                </span>
              </span>
              {person.id === viewer.userId ? (
                <span className="badge badge-done">You (admin)</span>
              ) : (
                <ActionForm action={setUserRole} submitLabel="Save" className="inline-form role-form">
                  <input type="hidden" name="user_id" value={person.id} />
                  <label className="field">
                    <span className="visually-hidden">Role for {person.full_name ?? person.email}</span>
                    <select name="role" defaultValue={person.role}>
                      <option value="client">Client</option>
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>
                </ActionForm>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
