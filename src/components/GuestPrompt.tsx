"use client";

import { useEffect, useRef, useState } from "react";
import { signInWithGoogle } from "@/lib/auth-client";

const DELAY_MS = 5 * 60 * 1000;
const SINCE_KEY = "adamstech:guest-since";
const DISMISSED_KEY = "adamstech:guest-prompt-dismissed";

/** After about 5 minutes as a guest, offers to continue with Google. Shown once per browser session. */
export function GuestPrompt() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let since = Date.now();
    try {
      if (sessionStorage.getItem(DISMISSED_KEY)) return;
      const stored = sessionStorage.getItem(SINCE_KEY);
      if (stored) {
        since = Number(stored);
      } else {
        sessionStorage.setItem(SINCE_KEY, String(since));
      }
    } catch {
      // Storage can be blocked. The prompt then simply counts from this page load.
    }

    const wait = Math.max(0, DELAY_MS - (Date.now() - since));
    const timer = window.setTimeout(() => setOpen(true), wait);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Ignore blocked storage.
    }
    setOpen(false);
  }

  async function handleContinue() {
    setPending(true);
    setError(null);
    const message = await signInWithGoogle(window.location.pathname);
    if (message) {
      setError(message);
      setPending(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="prompt" onClose={dismiss} aria-labelledby="guest-prompt-title">
      <h2 id="guest-prompt-title">Keep going with Google?</h2>
      <p>
        You have been browsing for a few minutes. Continue with the Google account in this browser to ask the AI
        assistant, message our admin and place orders.
      </p>
      <div className="prompt-actions">
        <button type="button" className="btn btn-primary" onClick={handleContinue} disabled={pending}>
          {pending ? "Opening Google..." : "Continue with Google"}
        </button>
        <button type="button" className="btn btn-quiet" onClick={dismiss}>
          Not now
        </button>
      </div>
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </dialog>
  );
}
