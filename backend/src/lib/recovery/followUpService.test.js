import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  listFollowUps,
  listOverdue,
  getFollowUp,
  createFollowUp,
  updateFollowUp,
  completeFollowUp,
  deleteFollowUp,
  isOverdue,
  FollowUpStatus,
  __resetFollowUps,
} from "./followUpService.js";

const PAST = "2020-01-01";
const FUTURE = "2999-01-01";

beforeEach(() => __resetFollowUps());
after(() => __resetFollowUps());

test("createFollowUp persists with defaults", () => {
  const f = createFollowUp("c1", { title: "Verify billing", dueDate: FUTURE, assignedExecutive: "leo" });
  assert.ok(f.id);
  assert.equal(f.status, FollowUpStatus.PLANNED);
  assert.equal(f.completionDate, null);
  assert.equal(f.dueDate, FUTURE);
  assert.equal(f.overdue, false);
  assert.equal(getFollowUp(f.id).title, "Verify billing");
});

test("createFollowUp requires a title", () => {
  assert.throws(() => createFollowUp("c1", { title: " " }), /title is required/);
});

test("isOverdue: past due + open = overdue; closed or future = not", () => {
  assert.equal(isOverdue({ dueDate: PAST, status: "Planned" }), true);
  assert.equal(isOverdue({ dueDate: PAST, status: "Completed" }), false);
  assert.equal(isOverdue({ dueDate: PAST, status: "Cancelled" }), false);
  assert.equal(isOverdue({ dueDate: FUTURE, status: "Planned" }), false);
  assert.equal(isOverdue({ dueDate: null, status: "Planned" }), false);
});

test("listOverdue returns only overdue follow-ups; list puts them first", () => {
  createFollowUp("c1", { title: "future", dueDate: FUTURE });
  const od = createFollowUp("c1", { title: "late", dueDate: PAST });
  createFollowUp("c2", { title: "other", dueDate: PAST });
  const overdue = listOverdue("c1");
  assert.equal(overdue.length, 1);
  assert.equal(overdue[0].id, od.id);
  assert.equal(listFollowUps("c1")[0].title, "late", "overdue sorts first");
});

test("completeFollowUp sets Completed status and completionDate", () => {
  const f = createFollowUp("c1", { title: "x", dueDate: PAST });
  const done = completeFollowUp(f.id);
  assert.equal(done.status, FollowUpStatus.COMPLETED);
  assert.ok(done.completionDate);
  assert.equal(done.overdue, false, "completed is no longer overdue");
});

test("updateFollowUp edits fields, returns null if missing", () => {
  const f = createFollowUp("c1", { title: "draft" });
  const up = updateFollowUp(f.id, { status: FollowUpStatus.SCHEDULED, dueDate: FUTURE, notes: "call at 3pm" });
  assert.equal(up.status, FollowUpStatus.SCHEDULED);
  assert.equal(up.dueDate, FUTURE);
  assert.equal(up.notes, "call at 3pm");
  assert.equal(updateFollowUp("nope", {}), null);
});

test("deleteFollowUp removes the follow-up", () => {
  const f = createFollowUp("c1", { title: "x" });
  assert.equal(deleteFollowUp(f.id), true);
  assert.equal(getFollowUp(f.id), null);
  assert.equal(deleteFollowUp("nope"), false);
});
