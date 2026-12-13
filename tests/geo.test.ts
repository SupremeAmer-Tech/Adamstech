import assert from "node:assert/strict";
import { test } from "node:test";
import { describeAge, directionsUrl, formatDistance, haversineKm, isValidPoint, pinUrl } from "../src/domain/geo.ts";

const abuja = { lat: 9.0765, lng: 7.3986 };
const lagos = { lat: 6.5244, lng: 3.3792 };

test("distance between Abuja and Lagos is about 530 km", () => {
  const km = haversineKm(abuja, lagos);
  assert.ok(km > 500 && km < 560, `got ${km}`);
});

test("distance is zero for the same point and symmetric", () => {
  assert.equal(haversineKm(abuja, abuja), 0);
  assert.ok(Math.abs(haversineKm(abuja, lagos) - haversineKm(lagos, abuja)) < 1e-9);
});

test("a short hop is measured in metres", () => {
  const near = { lat: abuja.lat + 0.001, lng: abuja.lng };
  const km = haversineKm(abuja, near);
  assert.ok(km > 0.1 && km < 0.12, `got ${km}`);
});

test("distance is shown in friendly units", () => {
  assert.equal(formatDistance(0.01), "here");
  assert.equal(formatDistance(0.3), "300 m");
  assert.equal(formatDistance(0.996), "1.0 km");
  assert.equal(formatDistance(2.46), "2.5 km");
  assert.equal(formatDistance(12.4), "12 km");
});

test("points are validated", () => {
  assert.equal(isValidPoint(abuja), true);
  assert.equal(isValidPoint({ lat: 91, lng: 0 }), false);
  assert.equal(isValidPoint({ lat: 0, lng: -181 }), false);
  assert.equal(isValidPoint({ lat: Number.NaN, lng: 0 }), false);
});

test("map links carry the coordinates", () => {
  assert.equal(directionsUrl(abuja), "https://www.google.com/maps/dir/?api=1&destination=9.0765,7.3986");
  assert.equal(pinUrl(abuja), "https://www.google.com/maps/search/?api=1&query=9.0765,7.3986");
});

test("age is described in plain words", () => {
  assert.equal(describeAge(5_000), "just now");
  assert.equal(describeAge(45_000), "45 sec ago");
  assert.equal(describeAge(3 * 60_000), "3 min ago");
  assert.equal(describeAge(2 * 3_600_000), "2 h ago");
  assert.equal(describeAge(72 * 3_600_000), "3 days ago");
  assert.equal(describeAge(-1000), "just now");
});
