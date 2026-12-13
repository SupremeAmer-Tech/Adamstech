export type ReviewResult =
  | { ok: true; rating: number; comment: string }
  | { ok: false; error: string };

export function validateReview(rating: unknown, comment: unknown): ReviewResult {
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Choose a rating from 1 to 5 stars." };
  }
  const text = typeof comment === "string" ? comment.trim() : "";
  if (text.length < 3) {
    return { ok: false, error: "Write a few words about the job." };
  }
  if (text.length > 1000) {
    return { ok: false, error: "Keep your review under 1000 characters." };
  }
  return { ok: true, rating, comment: text };
}
