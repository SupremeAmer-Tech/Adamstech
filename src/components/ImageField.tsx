"use client";

import { useState, type ChangeEvent } from "react";
import { publicUrl, uploadImage } from "@/lib/storage-client";

interface Props {
  /** The name of the hidden field that carries the address of the uploaded image. */
  name: string;
  label: string;
}

/** Uploads one picture to the public project-images bucket and passes its address to the form. */
export function ImageField({ name, label }: Props) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setError(null);
    setBusy(true);
    const result = await uploadImage("project-images", "site", file);
    setBusy(false);
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setUrl(publicUrl("project-images", result.path));
  }

  return (
    <div className="field">
      <span>{label}</span>
      <input type="hidden" name={name} value={url} />
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Chosen" className="image-preview" />
      ) : null}
      <label className="btn btn-quiet">
        {busy ? "Uploading..." : url ? "Choose a different picture" : "Choose a picture"}
        <input type="file" accept="image/*" className="visually-hidden" onChange={handleChange} disabled={busy} />
      </label>
      {error ? (
        <small role="alert" className="form-error">
          {error}
        </small>
      ) : null}
    </div>
  );
}
