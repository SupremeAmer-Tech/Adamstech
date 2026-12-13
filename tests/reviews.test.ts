import assert from "node:assert/strict";
import { test } from "node:test";
import { validateReview } from "../src/domain/reviews.ts";

test("a good review is accepted and trimmed", () => {
  const result = validateReview(5, "  Quick and neat work  ");
  assert.deepEqual(result, { ok: true, rating: 5, comment: "Quick and neat work" });
});

test("rating must be a whole number from 1 to 5", () => {
  for (const rating of [0, 6, 3.5, "5", null, undefined, Number.NaN]) {
    assert.equal(validateReview(rating, "Fine work").ok, false, String(rating));
  }
  for (const rating of [1, 2, 3, 4, 5]) {
    assert.equal(validateReview(rating, "Fine work").ok, true, String(rating));
  }
});

test("the comment must have a few words but not too many", () => {
  assert.equal(validateReview(5, "").ok, false);
  assert.equal(validateReview(5, "ok").ok, false);
  assert.equal(validateReview(5, "   ").ok, false);
  assert.equal(validateReview(5, 42).ok, false);
  assert.equal(validateReview(5, "x".repeat(1001)).ok, false);
  assert.equal(validateReview(5, "x".repeat(1000)).ok, true);
});
