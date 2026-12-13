"use client";

import { useActionState, useEffect, useRef, useTransition, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/action";

interface Props {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  className?: string;
  submitClassName?: string;
  /** Clear the fields after a successful save. */
  resetOnSuccess?: boolean;
  /** Ask before submitting, e.g. "Cancel this job?". */
  confirmText?: string;
  /** Keep the button off, for example while a file is still uploading. */
  disabled?: boolean;
  /** Runs once after each successful save, for state the browser cannot reset by itself. */
  onSuccess?: () => void;
}

/**
 * A form that runs a server action, shows its message, and keeps what the person typed
 * when something goes wrong. Fields inside should be plain inputs with a `name`.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "Saving...",
  className = "form",
  submitClassName = "btn btn-primary",
  resetOnSuccess = false,
  confirmText,
  disabled = false,
  onSuccess,
}: Props) {
  const [state, dispatch, pending] = useActionState(action, null);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const onSuccessRef = useRef(onSuccess);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (!state?.ok) return;
    if (resetOnSuccess) formRef.current?.reset();
    onSuccessRef.current?.();
  }, [state, resetOnSuccess]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmText && !window.confirm(confirmText)) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return (
    <form ref={formRef} className={className} onSubmit={handleSubmit}>
      {children}
      <div>
        <button type="submit" className={submitClassName} disabled={pending || disabled}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
      {state ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "form-ok" : "form-error"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
