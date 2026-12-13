import type { Metadata } from "next";
import { decideReview } from "@/actions/home";
import { ActionForm } from "@/components/ActionForm";
import { StarRating } from "@/components/StarRating";
import { formatDate } from "@/lib/format";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Review } from "@/types/database";

export const metadata: Metadata = { title: "Reviews | Admin" };

const LABEL = { pending: "Waiting", approved: "On the site", rejected: "Hidden" } as const;

function DecisionButtons({ id, status }: { id: string; status: "pending" | "approved" | "rejected" }) {
  return (
    <div className="row-actions">
      {status !== "approved" ? (
        <ActionForm action={decideReview} submitLabel="Approve" submitClassName="btn btn-primary btn-small" className="inline-form">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="decision" value="approved" />
        </ActionForm>
      ) : null}
      {status !== "rejected" ? (
        <ActionForm
          action={decideReview}
          submitLabel={status === "approved" ? "Hide" : "Reject"}
          submitClassName="btn btn-quiet btn-small"
          className="inline-form"
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="decision" value="rejected" />
        </ActionForm>
      ) : null}
    </div>
  );
}

export default async function AdminReviewsPage() {
  await requirePage(["admin"], "/admin/reviews");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, author_name, rating, comment, created_at, status")
    .order("created_at", { ascending: false });
  const reviews = (data ?? []) as Required<Review>[];
  const waiting = reviews.filter((r) => r.status === "pending");
  const decided = reviews.filter((r) => r.status !== "pending");

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Reviews</h1>
        <p className="lede">
          Only customers with a finished job can leave a review, once per job. A review appears on the site after you
          approve it. You can approve or hide a review, but never change what the customer wrote.
        </p>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          Review approval is not set up yet. Run supabase/004_home.sql in the Supabase SQL editor.
        </p>
      ) : null}

      <div className="stack">
        <h2>Waiting for you ({waiting.length})</h2>
        {waiting.length === 0 ? (
          <p className="empty">Nothing waiting. New reviews show up here.</p>
        ) : (
          <ul className="review-queue">
            {waiting.map((review) => (
              <li key={review.id} className="card stack">
                <StarRating value={review.rating} />
                <blockquote>{review.comment}</blockquote>
                <p className="muted">
                  {review.author_name}, {formatDate(review.created_at)}
                </p>
                <DecisionButtons id={review.id} status={review.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="stack">
        <h2>Already decided</h2>
        {decided.length === 0 ? (
          <p className="empty">Nothing yet.</p>
        ) : (
          <ul className="review-queue">
            {decided.map((review) => (
              <li key={review.id} className="card stack">
                <p className="muted">
                  <strong>{LABEL[review.status]}</strong> · {review.author_name}, {formatDate(review.created_at)}
                </p>
                <StarRating value={review.rating} />
                <blockquote>{review.comment}</blockquote>
                <DecisionButtons id={review.id} status={review.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
