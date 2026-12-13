"use client";

import { createClient } from "@/lib/supabase/client";
import type { PhotoKind } from "@/types/database";

/** Shrinks a phone photo before upload: longest side 1600 px, JPEG. Saves the customer's data. */
export async function compressImage(file: File, maxEdge = 1600, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not prepare the photo.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("Your browser could not prepare the photo.");
  return blob;
}

export interface UploadOutcome {
  uploaded: number;
  failed: number;
  firstError: string | null;
}

/**
 * Uploads photos to the private job-photos bucket and records them on the job.
 * Each photo is compressed first. Works for the customer (request photos) and for
 * staff and admin (before and after photos); the database decides who is allowed.
 */
export async function uploadJobPhotos(
  jobId: string,
  userId: string,
  kind: PhotoKind,
  files: readonly File[],
): Promise<UploadOutcome> {
  const supabase = createClient();
  const outcome: UploadOutcome = { uploaded: 0, failed: 0, firstError: null };

  for (const file of files) {
    try {
      const blob = await compressImage(file);
      const path = `${jobId}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from("job-photos")
        .upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (uploadError) throw new Error(uploadError.message);

      const { error: rowError } = await supabase
        .from("job_photos")
        .insert({ job_id: jobId, path, kind, uploaded_by: userId });
      if (rowError) {
        await supabase.storage.from("job-photos").remove([path]);
        throw new Error(rowError.message);
      }
      outcome.uploaded += 1;
    } catch (error) {
      outcome.failed += 1;
      outcome.firstError ??= error instanceof Error ? error.message : "Upload failed.";
    }
  }
  return outcome;
}

/** Uploads one image to a bucket and returns its path, or an error message. */
export async function uploadImage(
  bucket: string,
  folder: string,
  file: File,
): Promise<{ path: string; error: null } | { path: null; error: string }> {
  try {
    const blob = await compressImage(file);
    const path = `${folder}/${crypto.randomUUID()}.jpg`;
    const { error } = await createClient().storage.from(bucket).upload(path, blob, {
      contentType: "image/jpeg",
      upsert: false,
    });
    if (error) return { path: null, error: error.message };
    return { path, error: null };
  } catch (error) {
    return { path: null, error: error instanceof Error ? error.message : "Upload failed." };
  }
}

/** The public address of a file in a public bucket (such as project-images). */
export function publicUrl(bucket: string, path: string): string {
  return createClient().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
