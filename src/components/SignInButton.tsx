"use client";

import { useState } from "react";
import { signInWithGoogle } from "@/lib/auth-client";

export function SignInButton({ next = "/", label = "Continue with Google" }: { next?: string; label?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    const message = await signInWithGoogle(next);
    if (message) {
      setError(message);
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-primary" onClick={handleClick} disabled={pending}>
        {pending ? "Opening Google..." : label}
      </button>
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
