import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  configureAssignment,
  assign,
  reassign,
  removeAssignment,
  getAssignment,
  listAssignments,
  getAssignmentHistory,
  AssignmentStatus,
  __resetAssignments,
} from "./assignmentService.js";

let owners; // mecanismo de propiedad simulado (no toca assignments.json real)

beforeEach(() => {
  __resetAssignments();
  owners = new Map();
  configureAssignment({
    setOwner: (id, exec) => owners.set(id, exec),
    getOwner: (id) => owners.get(id) ?? null,
    clearOwner: (id) => owners.delete(id),
    getQueueEntry: (id) => ({ customerName: `Name ${id}`, priority: "High", recommendationSummary: "engage billing" }),
  });
});
after(() => __resetAssignments());

test("assign creates an Assigned record and sets the portfolio owner", () => {
  const rec = assign("c1", "alice");
  assert.equal(rec.executive, "alice");
  assert.equal(rec.assignmentStatus, AssignmentStatus.ASSIGNED);
  assert.equal(rec.customerName, "Name c1");
  assert.equal(rec.priority, "High");
  assert.equal(rec.priorityReason, "engage billing");
  assert.ok(rec.assignmentDate);
  assert.equal(owners.get("c1"), "alice", "owner synced to portfolio");
  assert.equal(getAssignment("c1").executive, "alice");
});

test("assign requires an executive", () => {
  assert.throws(() => assign("c1", ""), /executive is required/);
});

test("reassign moves ownership and keeps the previous assignment in history", () => {
  assign("c1", "alice");
  const rec = reassign("c1", "bob");
  assert.equal(rec.executive, "bob");
  assert.equal(owners.get("c1"), "bob");
  const history = getAssignmentHistory("c1");
  assert.equal(history.length, 1);
  assert.equal(history[0].executive, "alice");
  assert.ok(history[0].endedAt);
});

test("reassign returns null when there is no active assignment", () => {
  assert.equal(reassign("ghost", "bob"), null);
});

test("only one active assignment exists per customer", () => {
  assign("c1", "alice");
  assign("c1", "bob"); // re-assign via assign()
  const rec = getAssignment("c1");
  assert.equal(rec.executive, "bob");
  assert.equal(rec.history.length, 1, "previous kept once");
  assert.equal(listAssignments().filter((a) => a.customerId === "c1").length, 1, "single record");
});

test("removeAssignment unassigns, clears owner and preserves history", () => {
  assign("c1", "alice");
  const rec = removeAssignment("c1");
  assert.equal(rec.executive, null);
  assert.equal(rec.assignmentStatus, AssignmentStatus.UNASSIGNED);
  assert.equal(owners.has("c1"), false, "owner cleared");
  assert.equal(getAssignmentHistory("c1").length, 1, "history preserved");
});

test("listAssignments returns all records", () => {
  assign("c1", "alice");
  assign("c2", "bob");
  assert.equal(listAssignments().length, 2);
});
