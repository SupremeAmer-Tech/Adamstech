import { formatDate } from "@/lib/format";
import type { Review, ReviewStats } from "@/types/database";
import { StarRating } from "./StarRating";

export function RatingSummary({ stats }: { stats: ReviewStats }) {
  if (stats.total === 0) return null;
  return (
    <div className="rating-summary">
      <p className="rating-number">{stats.average.toFixed(1)}</p>
      <div>
        <StarRating value={stats.average} />
        <p className="muted">
          from {stats.total} {stats.total === 1 ? "review" : "reviews"}
        </p>
      </div>
    </div>
  );
}

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <p className="empty">No reviews yet. They appear here after a customer finishes a job with us.</p>;
  }

  return (
    <ul className="review-list" data-reveal="group">
      {reviews.map((review) => (
        <li key={review.id} className="review">
          <StarRating value={review.rating} />
          <blockquote>{review.comment}</blockquote>
          <p className="muted">
            {review.author_name}, {formatDate(review.created_at)}
          </p>
        </li>
      ))}
    </ul>
  );
}
