import assert from "node:assert/strict";
import { test } from "node:test";
import { CATEGORIES, SERVICES, validateOrder } from "../src/domain/orders.ts";

const valid = {
  category: "maintenance",
  service: "Leak repair",
  description: "  The kitchen pipe under the sink is leaking  ",
  address: " 12 Aminu Kano Crescent, Wuse 2 ",
  landmark: "",
  lat: 9.0765,
  lng: 7.3986,
  country: " Nigeria ",
};

test("a complete order is accepted and cleaned up", () => {
  const result = validateOrder(valid);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.description, "The kitchen pipe under the sink is leaking");
    assert.equal(result.value.address, "12 Aminu Kano Crescent, Wuse 2");
    assert.equal(result.value.landmark, null);
    assert.equal(result.value.country, "Nigeria");
  }
});

test("every listed service belongs to a real category", () => {
  for (const category of CATEGORIES) {
    assert.ok(SERVICES[category].length > 0, category);
    for (const service of SERVICES[category]) {
      const result = validateOrder({ ...valid, category, service });
      assert.equal(result.ok, true, `${category}: ${service}`);
    }
  }
});

test("a service from another category is rejected", () => {
  const result = validateOrder({ ...valid, category: "emergency", service: "Bathroom installation" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.errors.service);
});

test("unknown category is rejected", () => {
  const result = validateOrder({ ...valid, category: "gardening" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.errors.category);
});

test("description and address length limits", () => {
  const short = validateOrder({ ...valid, description: "leak" });
  assert.equal(short.ok, false);
  if (!short.ok) assert.ok(short.errors.description);

  const long = validateOrder({ ...valid, description: "x".repeat(2001) });
  assert.equal(long.ok, false);

  const noAddress = validateOrder({ ...valid, address: "  " });
  assert.equal(noAddress.ok, false);
  if (!noAddress.ok) assert.ok(noAddress.errors.address);

  const longLandmark = validateOrder({ ...valid, landmark: "x".repeat(201) });
  assert.equal(longLandmark.ok, false);
  if (!longLandmark.ok) assert.ok(longLandmark.errors.landmark);
});

test("the job location must be chosen on the map", () => {
  const cases: Array<Record<string, unknown>> = [
    { lat: undefined, lng: undefined },
    { lat: 0, lng: 0 },
    { lat: 95, lng: 7 },
    { lat: 9, lng: 200 },
    { lat: "9.07", lng: "7.39" },
    { lat: Number.NaN, lng: 7 },
  ];
  for (const bad of cases) {
    const result = validateOrder({ ...valid, ...bad });
    assert.equal(result.ok, false, JSON.stringify(bad));
    if (!result.ok) assert.ok(result.errors.location, JSON.stringify(bad));
  }
});

test("locations outside Nigeria are fine", () => {
  const result = validateOrder({ ...valid, lat: 5.6037, lng: -0.187, country: "Ghana" });
  assert.equal(result.ok, true);
});

test("garbage input never throws", () => {
  for (const input of [null, undefined, 42, "text", [], {}]) {
    const result = validateOrder(input);
    assert.equal(result.ok, false);
  }
});
