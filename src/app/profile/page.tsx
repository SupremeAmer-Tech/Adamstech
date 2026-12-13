import type { Metadata } from "next";
import Link from "next/link";
import { updatePhone } from "@/actions/profile";
import { ActionForm } from "@/components/ActionForm";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const viewer = await requirePage(null, "/profile");
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, email, phone, role")
    .eq("id", viewer.userId)
    .maybeSingle();
  const profile = data as Pick<Profile, "full_name" | "email" | "phone" | "role"> | null;

  return (
    <section className="page">
      <div className="shell page-narrow stack-lg">
        <div>
          <h1 className="page-title">Your profile</h1>
          <p className="lede">{profile?.full_name ?? viewer.name ?? "Signed in with Google"}</p>
          {profile?.email ? <p className="muted">{profile.email}</p> : null}
        </div>

        <div className="card stack">
          <h2>Quick links</h2>
          <ul className="link-list">
            <li>
              <Link href="/orders">My orders</Link>
            </li>
            <li>
              <Link href="/orders/new">Place a new order</Link>
            </li>
            <li>
              <Link href="/support">Support chat</Link>
            </li>
            <li>
              <Link href="/notifications">Notifications</Link>
            </li>
          </ul>
        </div>

        <div className="card stack">
          <h2>Phone number</h2>
          <p className="muted">Your plumber can call you on this number once a job is assigned. Only they and our admin can see it.</p>
          <ActionForm action={updatePhone} submitLabel="Save phone number">
            <label className="field">
              <span>Phone</span>
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                defaultValue={profile?.phone ?? ""}
                placeholder="+234 801 234 5678"
                maxLength={20}
              />
            </label>
          </ActionForm>
        </div>
      </div>
    </section>
  );
}
