import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HANDOVER_MARKER,
  buildSystemPrompt,
  fitKnowledge,
  handoverReply,
  isRateLimited,
  needsHuman,
  shouldAiReply,
  splitHandover,
  toModelMessages,
  type ChatMessage,
} from "../src/domain/chat.ts";

test("emergencies need a person", () => {
  for (const text of [
    "My pipe has burst!",
    "water is flooding my kitchen",
    "There is sewage coming up the shower",
    "the tank is overflowing",
    "we have no water since morning",
    "please come urgently",
    "I smell a gas leak",
  ]) {
    assert.equal(needsHuman(text), "emergency", text);
  }
});

test("complaints and requests for a person need a person", () => {
  assert.equal(needsHuman("I want a refund"), "complaint");
  assert.equal(needsHuman("I am not happy with the work"), "complaint");
  assert.equal(needsHuman("Can I talk to a real person?"), "human_request");
  assert.equal(needsHuman("let me speak to the admin please"), "human_request");
});

test("emergency wins when several apply", () => {
  assert.equal(needsHuman("I am not happy and my pipe has burst"), "emergency");
});

test("ordinary questions are left to the AI", () => {
  for (const text of [
    "Do you work on Sundays?",
    "How do I place an order?",
    "Do you offer emergency call-outs?",
    "Which areas do you cover?",
    "",
  ]) {
    assert.equal(needsHuman(text), null, text);
  }
});

test("handover replies mention the phone number only when there is one", () => {
  assert.match(handoverReply("emergency", "+234 800 000 0000"), /\+234 800 000 0000/);
  assert.doesNotMatch(handoverReply("emergency", ""), /call/);
  assert.match(handoverReply("complaint", ""), /sorry/i);
  assert.match(handoverReply("human_request", ""), /admin/i);
});

test("the AI stays quiet while an admin is replying", () => {
  const now = Date.parse("2026-12-03T12:00:00Z");
  assert.equal(shouldAiReply(null, now), true);
  assert.equal(shouldAiReply("2026-12-03T11:50:00Z", now), false);
  assert.equal(shouldAiReply("2026-12-03T11:20:00Z", now), true);
  assert.equal(shouldAiReply("not a date", now), true);
});

test("a client is limited to 20 messages in 10 minutes", () => {
  const now = Date.parse("2026-12-03T12:00:00Z");
  const recent = Array.from({ length: 19 }, (_, i) => now - i * 1000);
  assert.equal(isRateLimited(recent, now), false);
  assert.equal(isRateLimited([...recent, now - 20_000], now), true);
  const old = Array.from({ length: 30 }, () => now - 11 * 60_000);
  assert.equal(isRateLimited(old, now), false);
  assert.equal(isRateLimited([new Date(now - 1000).toISOString()], now, 1), true);
});

test("the handover marker is hidden from the customer", () => {
  assert.deepEqual(splitHandover(`I do not know that. ${HANDOVER_MARKER}`), {
    text: "I do not know that.",
    handover: true,
  });
  assert.deepEqual(splitHandover("We open at 8am."), { text: "We open at 8am.", handover: false });
  const onlyMarker = splitHandover(HANDOVER_MARKER);
  assert.equal(onlyMarker.handover, true);
  assert.ok(onlyMarker.text.length > 0);
  assert.ok(!onlyMarker.text.includes("["));
});

test("knowledge is trimmed to the budget, keeping the earliest entries", () => {
  const entries = [
    { title: "A", content: "x".repeat(50) },
    { title: "B", content: "y".repeat(50) },
    { title: "C", content: "z".repeat(50) },
  ];
  assert.equal(fitKnowledge(entries, 1000).length, 3);
  assert.equal(fitKnowledge(entries, 110).length, 2);
  assert.equal(fitKnowledge(entries, 10).length, 0);
});

test("the AI instructions carry the rules and the company facts", () => {
  const prompt = buildSystemPrompt({
    companyName: "Adams Tech Plumbing Limited",
    base: "Abuja, Nigeria",
    phone: "+2348000000000",
    orderPath: "/orders/new",
    knowledge: [{ title: "Hours", content: "Monday to Saturday, 8am to 6pm." }],
  });
  assert.match(prompt, /Adams Tech Plumbing Limited/);
  assert.match(prompt, /Monday to Saturday, 8am to 6pm\./);
  assert.match(prompt, /\/orders\/new/);
  assert.match(prompt, /\+2348000000000/);
  assert.match(prompt, /\[\[HANDOVER\]\]/);
  assert.match(prompt, /Never state a price/);
});

test("the AI is told plainly when no company information exists", () => {
  const prompt = buildSystemPrompt({
    companyName: "X",
    base: "Y",
    phone: "",
    orderPath: "/orders/new",
    knowledge: [],
  });
  assert.match(prompt, /No company information has been added yet/);
});

test("chat history becomes model messages with the right roles", () => {
  const history: ChatMessage[] = [
    { sender: "client", body: "Hi", created_at: "2026-12-03T10:00:00Z" },
    { sender: "ai", body: "Hello!", created_at: "2026-12-03T10:00:05Z" },
    { sender: "admin", body: "I can help", created_at: "2026-12-03T10:01:00Z" },
    { sender: "client", body: "Thanks", created_at: "2026-12-03T10:02:00Z" },
  ];
  const messages = toModelMessages(history);
  assert.deepEqual(
    messages.map((m) => m.role),
    ["user", "assistant", "assistant", "user"],
  );
});

test("only the most recent messages are sent, and the newest always is", () => {
  const history: ChatMessage[] = Array.from({ length: 30 }, (_, i) => ({
    sender: "client" as const,
    body: `message ${i}`,
    created_at: "2026-12-03T10:00:00Z",
  }));
  const messages = toModelMessages(history, 5);
  assert.equal(messages.length, 5);
  assert.equal(messages.at(-1)?.content, "message 29");

  const huge: ChatMessage[] = [{ sender: "client", body: "x".repeat(9000), created_at: "2026-12-03T10:00:00Z" }];
  assert.equal(toModelMessages(huge, 12, 6000).length, 1);
});
