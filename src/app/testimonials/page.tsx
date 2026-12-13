import type { Metadata } from "next";
import { RatingSummary, ReviewList } from "@/components/ReviewList";
import { getReviews, getReviewStats } from "@/lib/data";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  const [reviews, stats] = await Promise.all([getReviews(), getReviewStats()]);

  return (
    <section className="section">
      <div className="shell">
        <h1 className="page-title">Testimonials</h1>
        <p className="lede">Reviews from customers, shown exactly as they wrote them.</p>
        <div className="testimonial-layout">
          <RatingSummary stats={stats} />
          <ReviewList reviews={reviews} />
        </div>
      </div>
    </section>
  );
}
