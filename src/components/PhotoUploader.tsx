"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent } from "react";
import { uploadJobPhotos } from "@/lib/storage-client";
import type { PhotoKind } from "@/types/database";

const MAX_BYTES = 20 * 1024 * 1024;

interface Props {
  jobId: string;
  userId: string;
  kind: PhotoKind;
  /** Button text, e.g. "Add before photos". */
  label: string;
  /** How many more photos this job can take (the limit is 12 per job). */
  remaining?: number;
}

/** Picks photos, shrinks them, uploads them to the job, then refreshes the page. */
export function PhotoUploader({ jobId, userId, kind, label, remaining = 12 }: Props) {
  const router = useRouter();
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const chosen = Array.from<File>(input.files ?? []);
    input.value = "";
    if (chosen.length === 0) return;

    if (remaining <= 0) {
      setMessage({ ok: false, text: "This job already has the maximum of 12 photos." });
      return;
    }
    const files = chosen.slice(0, remaining).filter((file) => file.size <= MAX_BYTES);
    if (files.length === 0) {
      setMessage({ ok: false, text: "Those files are too large. Choose photos under 20 MB." });
      return;
    }

    setBusy(true);
    setMessage(null);
    const outcome = await uploadJobPhotos(jobId, userId, kind, files);
    setBusy(false);

    if (outcome.failed > 0) {
      setMessage({
        ok: false,
        text: `${outcome.uploaded} uploaded, ${outcome.failed} failed. ${outcome.firstError ?? ""}`.trim(),
      });
    } else {
      setMessage({ ok: true, text: `${outcome.uploaded} photo${outcome.uploaded === 1 ? "" : "s"} added.` });
    }
    router.refresh();
  }

  return (
    <div className="uploader">
      <label htmlFor={inputId} className={`btn btn-quiet${busy ? " is-busy" : ""}`}>
        {busy ? "Uploading..." : label}
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        multiple
        onChange={handleChange}
        disabled={busy}
        className="visually-hidden"
      />
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "form-ok" : "form-error"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
