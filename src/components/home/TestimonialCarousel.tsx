"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { chunk } from "@/domain/home";
import { formatDate } from "@/lib/format";
import type { Review } from "@/types/database";
import { StarRating } from "../StarRating";

const NARROW = "(max-width: 759px)";

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/** Three reviews at a time on wide screens, one on phones. Moves by itself unless the visitor prefers calm. */
export function TestimonialCarousel({ reviews }: { reviews: Review[] }) {
  const narrow = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
  const pages = chunk(reviews, narrow ? 1 : 3);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [calm, setCalm] = useState(true);
  const current = Math.min(index, Math.max(0, pages.length - 1));

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const go = useCallback((next: number) => setIndex((next + pages.length) % pages.length), [pages.length]);

  useEffect(() => {
    if (calm || paused || pages.length < 2) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % pages.length), 7000);
    return () => window.clearInterval(timer);
  }, [calm, paused, pages.length]);

  if (pages.length === 0) return null;

  return (
    <div
      className="carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Customer reviews"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="carousel-viewport">
        <div className="carousel-track" style={{ transform: `translateX(-${current * 100}%)` }}>
          {pages.map((page, pageIndex) => (
            <ul key={pageIndex} className="carousel-page" aria-hidden={pageIndex !== current} inert={pageIndex !== current}>
              {page.map((review) => (
                <li key={review.id} className="review-card">
                  <StarRating value={review.rating} />
                  <blockquote>{review.comment}</blockquote>
                  <p className="review-by">
                    <strong>{review.author_name}</strong>
                    <span className="muted">{formatDate(review.created_at)}</span>
                  </p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {pages.length > 1 ? (
        <div className="carousel-controls">
          <button type="button" className="carousel-arrow" aria-label="Previous reviews" onClick={() => go(current - 1)}>
            &larr;
          </button>
          <div className="carousel-dots">
            {pages.map((_, pageIndex) => (
              <button
                key={pageIndex}
                type="button"
                aria-label={`Show reviews ${pageIndex + 1} of ${pages.length}`}
                aria-current={pageIndex === current}
                onClick={() => go(pageIndex)}
              />
            ))}
          </div>
          <button type="button" className="carousel-arrow" aria-label="Next reviews" onClick={() => go(current + 1)}>
            &rarr;
          </button>
        </div>
      ) : null}
    </div>
  );
}
