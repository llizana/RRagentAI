import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  listActivities,
  getActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  ActivityType,
  ActivityStatus,
  __resetActivities,
} from "./activityService.js";

beforeEach(() => __resetActivities());
after(() => __resetActivities());

test("createActivity persists with defaults and metadata", () => {
  const a = createActivity("c1", { title: "Call customer", createdBy: "leo" });
  assert.ok(a.id);
  assert.equal(a.customerId, "c1");
  assert.equal(a.title, "Call customer");
  assert.equal(a.type, ActivityType.OTHER, "defaults to Other");
  assert.equal(a.status, ActivityStatus.PLANNED, "defaults to Planned");
  assert.equal(a.createdBy, "leo");
  assert.ok(a.createdAt);
  assert.equal(getActivity(a.id).title, "Call customer");
});

test("createActivity requires a title", () => {
  assert.throws(() => createActivity("c1", { title: "  " }), /title is required/);
});

test("createActivity validates type and status (falls back to defaults)", () => {
  const a = createActivity("c1", { title: "x", type: "Bogus", status: "Nope" });
  assert.equal(a.type, ActivityType.OTHER);
  assert.equal(a.status, ActivityStatus.PLANNED);
  const b = createActivity("c1", { title: "y", type: ActivityType.EXECUTIVE_MEETING, status: ActivityStatus.COMPLETED });
  assert.equal(b.type, ActivityType.EXECUTIVE_MEETING);
  assert.equal(b.status, ActivityStatus.COMPLETED);
});

test("listActivities returns a customer's activities newest-first", () => {
  createActivity("c1", { title: "first" });
  createActivity("c2", { title: "other customer" });
  createActivity("c1", { title: "second" });
  const list = listActivities("c1");
  assert.equal(list.length, 2);
  assert.equal(list[0].title, "second");
});

test("updateActivity changes fields, keeps id/customerId, returns null if missing", () => {
  const a = createActivity("c1", { title: "draft" });
  const updated = updateActivity(a.id, { status: ActivityStatus.IN_PROGRESS, title: "executive meeting" });
  assert.equal(updated.status, ActivityStatus.IN_PROGRESS);
  assert.equal(updated.title, "executive meeting");
  assert.equal(updated.id, a.id);
  assert.equal(updated.customerId, "c1");
  assert.ok(updated.updatedAt);
  assert.equal(updateActivity("nope", { title: "x" }), null);
});

test("deleteActivity removes the activity", () => {
  const a = createActivity("c1", { title: "x" });
  assert.equal(deleteActivity(a.id), true);
  assert.equal(getActivity(a.id), null);
  assert.equal(deleteActivity("nope"), false);
});

test("activities persist across a reload (file-backed)", () => {
  createActivity("c1", { title: "persisted" });
  // listActivities reads from disk each call → simula recarga.
  assert.equal(listActivities("c1").length, 1);
});
