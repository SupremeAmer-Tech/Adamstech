"use client";

import { useState, type ChangeEvent } from "react";
import { publicUrl, uploadImage } from "@/lib/storage-client";

interface Props {
  /** Every uploaded picture is sent under this form field name. */
  name: string;
  label: string;
  max?: number;
}

/** Uploads several pictures to the public project-images bucket and passes their addresses to the form. */
export function MultiImageField({ name, label, max = 12 }: Props) {
  const [urls, setUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;
    setError(null);
    setBusy(true);
    const added: string[] = [];
    for (const file of files.slice(0, Math.max(0, max - urls.length))) {
      const result = await uploadImage("project-images", "projects", file);
      if (result.error !== null) {
        setError(result.error);
        break;
      }
      added.push(publicUrl("project-images", result.path));
    }
    setBusy(false);
    if (added.length > 0) setUrls((current) => [...current, ...added]);
  }

  return (
    <div className="field">
      <span>{label}</span>
      {urls.map((url) => (
        <input key={url} type="hidden" name={name} value={url} />
      ))}
      {urls.length > 0 ? (
        <ul className="thumb-row">
          {urls.map((url) => (
            <li key={url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" />
              <button type="button" aria-label="Remove this picture" onClick={() => setUrls((c) => c.filter((u) => u !== url))}>
                &times;
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {urls.length < max ? (
        <label className="btn btn-quiet">
          {busy ? "Uploading..." : urls.length > 0 ? "Add more pictures" : "Choose pictures"}
          <input type="file" accept="image/*" multiple className="visually-hidden" onChange={handleChange} disabled={busy} />
        </label>
      ) : null}
      {error ? (
        <small role="alert" className="form-error">
          {error}
        </small>
      ) : null}
    </div>
  );
}
