import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMoney, sumItems, toMinor, validateItems } from "../src/domain/money.ts";

test("toMinor reads what people type", () => {
  assert.equal(toMinor("12500"), 1_250_000);
  assert.equal(toMinor("12,500.50"), 1_250_050);
  assert.equal(toMinor(" 1 000 "), 100_000);
  assert.equal(toMinor("0.5"), 50);
  assert.equal(toMinor("0.05"), 5);
  assert.equal(toMinor("19.99"), 1999);
  assert.equal(toMinor(150), 15_000);
});

test("toMinor refuses anything that is not a plain amount", () => {
  for (const bad of ["", "-5", "abc", "1e3", "12.345", "12.", ".5", "1,2,3.456", "NaN", "Infinity"]) {
    assert.equal(toMinor(bad), null, bad);
  }
  assert.equal(toMinor("99999999999999999999"), null);
});

test("amounts stay exact (no floating point drift)", () => {
  assert.equal(toMinor("0.1"), 10);
  assert.equal(toMinor("0.7"), 70);
  assert.equal(toMinor("1.15"), 115);
  assert.equal(sumItems([{ description: "x", qty: 3, unit_price_minor: 1999 }]), 5997);
});

test("formatMoney writes the currency in the Nigerian style", () => {
  assert.equal(formatMoney(2_500_000, "NGN"), "₦25,000.00");
  assert.equal(formatMoney(5, "NGN"), "₦0.05");
  assert.match(formatMoney(150_000, "USD"), /1,500\.00/);
});

test("validateItems adds up a good list", () => {
  const result = validateItems([
    { description: "  Pipe  ", qty: 2, unit_price_minor: 500_000 },
    { description: "Labour", qty: 1, unit_price_minor: 1_500_000 },
  ]);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.total, 2_500_000);
    assert.equal(result.items[0].description, "Pipe");
  }
});

test("validateItems refuses bad lists", () => {
  const item = { description: "Pipe", qty: 1, unit_price_minor: 100 };
  const bad: unknown[] = [
    null,
    [],
    "x",
    Array.from({ length: 41 }, () => item),
    [{ ...item, description: "   " }],
    [{ ...item, description: "x".repeat(201) }],
    [{ ...item, qty: 0 }],
    [{ ...item, qty: 1.5 }],
    [{ ...item, qty: 10_000 }],
    [{ ...item, qty: "2" }],
    [{ ...item, unit_price_minor: -1 }],
    [{ ...item, unit_price_minor: 0.5 }],
    [{ ...item, unit_price_minor: 10_000_000_001 }],
    [{ ...item, unit_price_minor: 0 }],
    [item, null],
  ];
  for (const input of bad) {
    assert.equal(validateItems(input).ok, false, JSON.stringify(input)?.slice(0, 80));
  }
});

test("the largest allowed quote still adds up exactly", () => {
  const items = Array.from({ length: 40 }, () => ({
    description: "Big job",
    qty: 9999,
    unit_price_minor: 10_000_000_000,
  }));
  const result = validateItems(items);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(Number.isSafeInteger(result.total), true);
    assert.equal(result.total, 40 * 9999 * 10_000_000_000);
  }
});
