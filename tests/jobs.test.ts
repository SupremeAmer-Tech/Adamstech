import assert from "node:assert/strict";
import { test } from "node:test";
import {
  JOB_STATUSES,
  canTransition,
  isJobStatus,
  isOpen,
  isTrackable,
  nextStaffStatus,
  progressIndex,
  type JobStatus,
} from "../src/domain/jobs.ts";

test("staff can only move one step forward", () => {
  assert.equal(canTransition("staff", "assigned", "on_the_way"), true);
  assert.equal(canTransition("staff", "on_the_way", "working"), true);
  assert.equal(canTransition("staff", "working", "done"), true);
  assert.equal(canTransition("staff", "assigned", "done"), false);
  assert.equal(canTransition("staff", "assigned", "working"), false);
  assert.equal(canTransition("staff", "working", "on_the_way"), false);
});

test("staff can never cancel or reopen a job", () => {
  for (const from of JOB_STATUSES) {
    assert.equal(canTransition("staff", from, "cancelled"), false, `cancel from ${from}`);
    assert.equal(canTransition("staff", from, "received"), false, `reopen from ${from}`);
  }
});

test("clients can cancel only before work starts", () => {
  assert.equal(canTransition("client", "received", "cancelled"), true);
  assert.equal(canTransition("client", "assigned", "cancelled"), true);
  assert.equal(canTransition("client", "on_the_way", "cancelled"), false);
  assert.equal(canTransition("client", "working", "cancelled"), false);
  assert.equal(canTransition("client", "done", "cancelled"), false);
  assert.equal(canTransition("client", "assigned", "done"), false);
});

test("admin can cancel any open job but never a closed one", () => {
  for (const from of ["received", "assigned", "on_the_way", "working"] as JobStatus[]) {
    assert.equal(canTransition("admin", from, "cancelled"), true, `cancel from ${from}`);
  }
  assert.equal(canTransition("admin", "done", "cancelled"), false);
  assert.equal(canTransition("admin", "cancelled", "cancelled"), false);
});

test("admin can skip forward but never go backwards", () => {
  assert.equal(canTransition("admin", "assigned", "done"), true);
  assert.equal(canTransition("admin", "on_the_way", "done"), true);
  assert.equal(canTransition("admin", "done", "working"), false);
  assert.equal(canTransition("admin", "working", "assigned"), false);
  assert.equal(canTransition("admin", "received", "working"), false);
});

test("nothing leaves a closed job", () => {
  for (const actor of ["client", "staff", "admin"] as const) {
    for (const to of JOB_STATUSES) {
      assert.equal(canTransition(actor, "done", to), false, `${actor} done -> ${to}`);
      assert.equal(canTransition(actor, "cancelled", to), false, `${actor} cancelled -> ${to}`);
    }
  }
});

test("nextStaffStatus follows the staff steps", () => {
  assert.equal(nextStaffStatus("assigned"), "on_the_way");
  assert.equal(nextStaffStatus("on_the_way"), "working");
  assert.equal(nextStaffStatus("working"), "done");
  assert.equal(nextStaffStatus("done"), null);
  assert.equal(nextStaffStatus("received"), null);
});

test("status helpers", () => {
  assert.equal(isJobStatus("working"), true);
  assert.equal(isJobStatus("flying"), false);
  assert.equal(isJobStatus(3), false);
  assert.equal(isOpen("received"), true);
  assert.equal(isOpen("done"), false);
  assert.equal(isOpen("cancelled"), false);
  assert.equal(isTrackable("on_the_way"), true);
  assert.equal(isTrackable("received"), false);
  assert.equal(isTrackable("done"), false);
  assert.equal(progressIndex("received"), 0);
  assert.equal(progressIndex("done"), 4);
  assert.equal(progressIndex("cancelled"), -1);
});
