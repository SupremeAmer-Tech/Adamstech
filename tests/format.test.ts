import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "../src/lib/format.ts";

test("safeNext keeps normal in-site paths", () => {
  assert.equal(safeNext("/orders/new"), "/orders/new");
  assert.equal(safeNext("/orders/new?category=emergency"), "/orders/new?category=emergency");
});

test("safeNext refuses anything that could leave the site", () => {
  for (const bad of ["//evil.com", "/\\evil.com", "/%5Cevil.com".replace("%5C", "\\"), "https://evil.com", "evil.com", "/a\nb", "", null, undefined]) {
    assert.equal(safeNext(bad as string | null | undefined), "/", String(bad));
  }
});
