import assert from "node:assert/strict";
import { test } from "node:test";
import { chunk, isPhotoSlot, isProjectCategory, isReviewDecision, rateLabel, starFills, validateRate } from "../src/domain/home.ts";

const base = { title: "Tap replacement", description: "", from: "15,000", to: "", unit: "per tap", order: "" };

test("a valid rate is stored in kobo", () => {
  const result = validateRate(base);
  assert.ok(result.ok);
  if (result.ok) {
    assert.equal(result.value.price_from, 1500000);
    assert.equal(result.value.price_to, null);
    assert.equal(result.value.unit, "per tap");
    assert.equal(result.value.description, null);
    assert.equal(result.value.sort_order, 0);
  }
});

test("a range keeps the highest price, an equal range collapses", () => {
  const range = validateRate({ ...base, to: "35000.50" });
  assert.ok(range.ok);
  if (range.ok) assert.equal(range.value.price_to, 3500050);
  const same = validateRate({ ...base, to: "15000" });
  assert.ok(same.ok);
  if (same.ok) assert.equal(same.value.price_to, null);
});

test("bad rates are refused with a reason", () => {
  assert.equal(validateRate({ ...base, title: "x" }).ok, false);
  assert.equal(validateRate({ ...base, from: "free" }).ok, false);
  assert.equal(validateRate({ ...base, from: "" }).ok, false);
  assert.equal(validateRate({ ...base, from: "-5" }).ok, false);
  assert.equal(validateRate({ ...base, to: "100" }).ok, false);
  assert.equal(validateRate({ ...base, to: "abc" }).ok, false);
  assert.equal(validateRate({ ...base, unit: "u".repeat(41) }).ok, false);
  assert.equal(validateRate({ ...base, order: "1000" }).ok, false);
  assert.equal(validateRate({ ...base, description: "d".repeat(301) }).ok, false);
});

test("rate labels read naturally", () => {
  assert.match(rateLabel(1500000, null), /^From .*15,000/);
  assert.match(rateLabel(1500000, 3500000), /15,000.* to .*35,000/);
  assert.match(rateLabel(1500000, 1500000), /^From /);
});

test("slots, categories and decisions are checked against known lists", () => {
  assert.equal(isPhotoSlot("hero"), true);
  assert.equal(isPhotoSlot("hero; drop table"), false);
  assert.equal(isProjectCategory("Bathrooms"), true);
  assert.equal(isProjectCategory("Spaceships"), false);
  assert.equal(isReviewDecision("approved"), true);
  assert.equal(isReviewDecision("deleted"), false);
});

test("star fills draw partial stars for an average", () => {
  assert.deepEqual(starFills(4.25), [1, 1, 1, 1, 0.25]);
  assert.deepEqual(starFills(0), [0, 0, 0, 0, 0]);
  assert.deepEqual(starFills(9), [1, 1, 1, 1, 1]);
  assert.deepEqual(starFills(Number.NaN), [0, 0, 0, 0, 0]);
});

test("chunk groups items into pages", () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5, 6, 7], 3), [[1, 2, 3], [4, 5, 6], [7]]);
  assert.deepEqual(chunk([], 3), []);
  assert.deepEqual(chunk([1], 0), []);
});
