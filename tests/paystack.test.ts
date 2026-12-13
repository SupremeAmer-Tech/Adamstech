import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import {
  coversInvoice,
  makePaymentReference,
  parseChargeSuccessEvent,
  parseVerifyResponse,
  verifyPaystackSignature,
} from "../src/domain/paystack.ts";

const secret = "sk_test_example_secret";
const body = JSON.stringify({
  event: "charge.success",
  data: { status: "success", reference: "ATP-ABC123", amount: 1_000_000, currency: "NGN" },
});
const sign = (raw: string, key = secret) => createHmac("sha512", key).update(raw).digest("hex");

test("a correctly signed webhook is accepted", () => {
  assert.equal(verifyPaystackSignature(body, sign(body), secret), true);
});

test("a wrong, missing or tampered signature is refused", () => {
  assert.equal(verifyPaystackSignature(body, sign(body, "another_secret"), secret), false);
  assert.equal(verifyPaystackSignature(body, null, secret), false);
  assert.equal(verifyPaystackSignature(body, "", secret), false);
  assert.equal(verifyPaystackSignature(body, "abc", secret), false);
  assert.equal(verifyPaystackSignature(body + " ", sign(body), secret), false);
  assert.equal(verifyPaystackSignature(body, sign(body), ""), false);
});

test("references are unique and readable", () => {
  const a = makePaymentReference();
  const b = makePaymentReference();
  assert.match(a, /^ATP-[0-9A-F]{18}$/);
  assert.notEqual(a, b);
});

test("Paystack's verify reply is read safely", () => {
  const good = { status: true, message: "ok", data: { status: "success", reference: "R1", amount: 500, currency: "NGN" } };
  assert.deepEqual(parseVerifyResponse(good), { status: "success", reference: "R1", amount: 500, currency: "NGN" });
  assert.equal(parseVerifyResponse({ ...good, status: false }), null);
  assert.equal(parseVerifyResponse({ status: true, data: { status: "success" } }), null);
  assert.equal(parseVerifyResponse(null), null);
  assert.equal(parseVerifyResponse("text"), null);
});

test("only a successful charge event is read from a webhook", () => {
  const charge = parseChargeSuccessEvent(body);
  assert.deepEqual(charge, { status: "success", reference: "ATP-ABC123", amount: 1_000_000, currency: "NGN" });
  assert.equal(parseChargeSuccessEvent("not json"), null);
  assert.equal(parseChargeSuccessEvent(JSON.stringify({ event: "transfer.success", data: {} })), null);
  const failed = JSON.stringify({
    event: "charge.success",
    data: { status: "failed", reference: "R", amount: 1, currency: "NGN" },
  });
  assert.equal(parseChargeSuccessEvent(failed), null);
});

test("a charge must match the invoice before it counts", () => {
  const charge = { status: "success", reference: "R1", amount: 1000, currency: "NGN" };
  const expected = { reference: "R1", amountMinor: 1000, currency: "NGN" };
  assert.equal(coversInvoice(charge, expected), true);
  assert.equal(coversInvoice({ ...charge, amount: 2000 }, expected), true);
  assert.equal(coversInvoice({ ...charge, amount: 999 }, expected), false);
  assert.equal(coversInvoice({ ...charge, currency: "USD" }, expected), false);
  assert.equal(coversInvoice({ ...charge, reference: "R2" }, expected), false);
  assert.equal(coversInvoice({ ...charge, status: "failed" }, expected), false);
});
