"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { submitReview } from "@/actions/reviews";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/**
 * A short chat after a finished job: how was it, then a few words.
 * The review appears on the Home and Testimonials pages straight away.
 */
export function ReviewChat({ jobId }: { jobId: string }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [state, dispatch, pending] = useActionState(submitReview, null);
  const [, startTransition] = useTransition();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("job_id", jobId);
    formData.set("rating", String(rating));
    formData.set("comment", comment);
    startTransition(() => dispatch(formData));
  }

  if (state?.ok) {
    return (
      <div className="review-chat" role="status">
        <p className="rc-bubble rc-bot">{state.message} Your review is now on our website.</p>
      </div>
    );
  }

  return (
    <div className="review-chat">
      <p className="rc-bubble rc-bot">The job is done. How was our service?</p>
      <div className="rc-stars" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} star${value === 1 ? "" : "s"}: ${RATING_WORDS[value]}`}
            className={`rc-star${value <= rating ? " is-on" : ""}`}
            onClick={() => setRating(value)}
          >
            ★
          </button>
        ))}
      </div>
      {rating > 0 ? (
        <>
          <p className="rc-bubble rc-me">{RATING_WORDS[rating]}</p>
          <p className="rc-bubble rc-bot">Thank you. Tell us a little about it, so others know what to expect.</p>
          <form onSubmit={handleSubmit} className="rc-form">
            <label className="visually-hidden" htmlFor="review-comment">
              Your review
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Was the plumber on time? Was the work neat?"
            />
            <button type="submit" className="btn btn-primary" disabled={pending || comment.trim().length < 3}>
              {pending ? "Sending..." : "Post my review"}
            </button>
          </form>
        </>
      ) : null}
      {state && !state.ok ? (
        <p role="alert" className="form-error">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
