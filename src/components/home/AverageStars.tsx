import { starFills } from "@/domain/home";

/** Five stars, filled to the exact average (4.25 fills the fifth star a quarter). */
export function AverageStars({ value }: { value: number }) {
  return (
    <span className="avg-stars" role="img" aria-label={`${value.toFixed(2).replace(/\.?0+$/, "")} out of 5 stars`}>
      {starFills(value).map((fill, index) => (
        <span key={index} className="avg-star" style={{ ["--fill" as string]: `${Math.round(fill * 100)}%` }} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}
