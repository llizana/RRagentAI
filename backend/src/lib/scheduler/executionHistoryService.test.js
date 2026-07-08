import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  loadExecutions,
  listExecutions,
  getExecution,
  startExecution,
  finishExecution,
  ExecutionStatus,
  TriggerSource,
  __resetHistory,
} from "./executionHistoryService.js";

beforeEach(() => __resetHistory());
after(() => __resetHistory()); // deja el archivo limpio ([])

test("startExecution creates a RUNNING record with metadata", () => {
  const rec = startExecution({ programId: "p1", programName: "Alpha", trigger: TriggerSource.MANUAL });
  assert.ok(rec.id);
  assert.equal(rec.status, ExecutionStatus.RUNNING);
  assert.equal(rec.programId, "p1");
  assert.equal(rec.programName, "Alpha");
  assert.equal(rec.trigger, "manual");
  assert.ok(rec.startTime);
  assert.equal(rec.endTime, null);
  assert.equal(rec.durationMs, null);
});

test("finishExecution sets end time, duration, status and metrics", () => {
  const { id, startTime } = startExecution({ programId: "p1", programName: "Alpha" });
  const done = finishExecution(id, { status: ExecutionStatus.COMPLETED, customersEvaluated: 5, customersUpdated: 4 });
  assert.equal(done.status, "completed");
  assert.equal(done.customersEvaluated, 5);
  assert.equal(done.customersUpdated, 4);
  assert.ok(done.endTime);
  assert.equal(typeof done.durationMs, "number");
  assert.ok(done.durationMs >= 0);
  assert.ok(new Date(done.endTime) >= new Date(startTime));
});

test("failed executions record an error message", () => {
  const { id } = startExecution({ programId: "p1", programName: "Alpha" });
  const done = finishExecution(id, { status: ExecutionStatus.FAILED, error: "boom" });
  assert.equal(done.status, "failed");
  assert.equal(done.error, "boom");
});

test("finishExecution on unknown id returns null", () => {
  assert.equal(finishExecution("nope", {}), null);
});

test("getExecution / listExecutions return persisted records (newest first)", () => {
  const a = startExecution({ programId: "p1", programName: "A" });
  const b = startExecution({ programId: "p2", programName: "B" });
  assert.equal(getExecution(a.id).programName, "A");
  const list = listExecutions();
  assert.equal(list.length, 2);
  // startTime de B >= A, así que B va primero (orden descendente).
  assert.equal(list[0].id, b.id);
});

test("history survives a reload (persisted to disk)", () => {
  const { id } = startExecution({ programId: "p1", programName: "Persisted" });
  finishExecution(id, { status: ExecutionStatus.COMPLETED, customersEvaluated: 2, customersUpdated: 2 });
  const n = loadExecutions(); // simula reinicio: recarga desde disco
  assert.equal(n, 1);
  const reloaded = getExecution(id);
  assert.equal(reloaded.programName, "Persisted");
  assert.equal(reloaded.status, "completed");
  assert.equal(reloaded.customersEvaluated, 2);
});
