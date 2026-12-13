"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="page">
      <div className="shell page-narrow stack">
        <h1 className="page-title">Something went wrong</h1>
        <p className="lede">We could not load this page. Please try again. If it keeps happening, tell us in the support chat.</p>
        <div className="cluster">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn-quiet">
            Go home
          </Link>
        </div>
      </div>
    </section>
  );
}
