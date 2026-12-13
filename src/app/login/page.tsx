import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInButton } from "@/components/SignInButton";
import { hasSupabase } from "@/lib/env";
import { safeNext } from "@/lib/format";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const viewer = await getViewer();

  if (viewer.role !== "guest") redirect(next);

  return (
    <section className="section">
      <div className="shell prose">
        <h1 className="page-title">Sign in</h1>
        <p className="lede">
          Use your Google account. You need it to place orders, message our admin and use the AI assistant. You can
          read the whole site without it.
        </p>
        {params.error ? (
          <p role="alert" className="form-error">
            Sign-in did not finish. Please try again.
          </p>
        ) : null}
        {hasSupabase ? (
          <SignInButton next={next} />
        ) : (
          <p className="empty">Sign-in is not set up yet.</p>
        )}
      </div>
    </section>
  );
}
