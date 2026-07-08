import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  configureScheduler,
  isProgramDue,
  executeProgram,
  tick,
  runProgramNow,
  startScheduler,
  stopScheduler,
  isRunning,
  getSchedulerStatus,
  __resetScheduler,
} from "./schedulerService.js";

const HOUR = 60 * 60 * 1000;

// Reloj controlable, instrumentación inyectada y grabador de historial falso
// (mantiene las pruebas sin disco ni IA).
let clock;
let programs;
let customers;
let evaluated; // ids evaluados (en orden)
let recorded;  // ejecuciones cerradas (finishExecution)
let execs;     // estado del grabador falso

function program(over = {}) {
  return { id: "p1", name: "Prog", status: "active", evaluationFrequency: "hourly", selectionCriteria: { x: 1 }, ...over };
}

function fakeRecorder() {
  return {
    startExecution: (meta) => {
      const id = "e" + (execs.size + 1);
      const rec = { id, ...meta, status: "running", startTime: "T0", endTime: null, durationMs: null, customersEvaluated: 0, customersUpdated: 0, error: null };
      execs.set(id, rec);
      return rec;
    },
    finishExecution: (id, data) => {
      const rec = { ...execs.get(id), ...data, endTime: "T1", durationMs: 5 };
      execs.set(id, rec);
      recorded.push(rec);
      return rec;
    },
  };
}

beforeEach(() => {
  __resetScheduler();
  clock = 1_000_000;
  programs = [program()];
  customers = ["a", "b", "c"];
  evaluated = [];
  recorded = [];
  execs = new Map();
  configureScheduler({
    intervalMs: 1000,
    now: () => clock,
    listActivePrograms: () => programs.filter((p) => p.status === "active"),
    getProgramById: (id) => programs.find((p) => p.id === id) ?? null,
    selectCustomers: () => customers,
    evaluateCustomer: (id) => { evaluated.push(id); return true; },
    ...fakeRecorder(),
  });
});

test("lifecycle: start is idempotent, stop works", () => {
  assert.equal(isRunning(), false);
  assert.equal(startScheduler(), true);
  assert.equal(isRunning(), true);
  assert.equal(startScheduler(), false, "second start is a no-op");
  assert.equal(stopScheduler(), true);
  assert.equal(isRunning(), false);
  assert.equal(stopScheduler(), false);
});

test("isProgramDue: never-run active program is due", () => {
  assert.equal(isProgramDue(program()), true);
});

test("isProgramDue: inactive program is never due", () => {
  assert.equal(isProgramDue(program({ status: "inactive" })), false);
  assert.equal(isProgramDue(program({ status: "draft" })), false);
});

test("isProgramDue: unknown frequency is not due", () => {
  assert.equal(isProgramDue(program({ evaluationFrequency: "yearly" })), false);
});

test("tick executes due active programs and invokes the engine per customer", () => {
  const results = tick();
  assert.equal(results.length, 1);
  assert.deepEqual(evaluated, ["a", "b", "c"]);
  assert.equal(results[0].customersEvaluated, 3);
  assert.equal(results[0].customersUpdated, 3);
  assert.equal(results[0].status, "completed");
  assert.equal(results[0].trigger, "scheduler");
});

test("tick skips inactive programs", () => {
  programs = [program({ status: "inactive" })];
  const results = tick();
  assert.equal(results.length, 0);
  assert.deepEqual(evaluated, []);
});

test("prevents duplicate execution until the frequency interval elapses", () => {
  tick();
  assert.equal(evaluated.length, 3);
  // Mismo instante: no debe volver a ejecutar (intervalo no transcurrido).
  tick();
  assert.equal(evaluated.length, 3, "not re-run within interval");
  // Avanza más de una hora → vuelve a ejecutar.
  clock += HOUR + 1;
  tick();
  assert.equal(evaluated.length, 6, "re-run after interval elapsed");
});

test("error isolation: a failing customer does not stop the rest", () => {
  configureScheduler({
    evaluateCustomer: (id) => {
      evaluated.push(id);
      if (id === "b") throw new Error("boom");
      return true;
    },
  });
  const [res] = tick();
  assert.deepEqual(evaluated, ["a", "b", "c"], "continued past the failure");
  assert.equal(res.customersEvaluated, 3);
  assert.equal(res.customersUpdated, 2, "b failed, a and c updated");
  assert.equal(res.status, "completed");
});

test("error isolation: a failing selectCustomers yields a failed result, no throw", () => {
  configureScheduler({ selectCustomers: () => { throw new Error("db down"); } });
  const [res] = tick();
  assert.equal(res.status, "failed");
  assert.ok(res.error.includes("db down"));
});

test("runProgramNow executes regardless of schedule with manual trigger", () => {
  tick(); // marca lastRunAt
  assert.equal(evaluated.length, 3);
  const res = runProgramNow("p1"); // no espera el intervalo
  assert.equal(res.trigger, "manual");
  assert.equal(evaluated.length, 6);
});

test("runProgramNow returns null only for an unknown program", () => {
  assert.equal(runProgramNow("nope"), null);
});

test("runProgramNow (manual override) runs an inactive program too", () => {
  programs = [program({ status: "inactive" })];
  const res = runProgramNow("p1");
  assert.ok(res, "executed despite being inactive");
  assert.equal(res.trigger, "manual");
  assert.deepEqual(evaluated, ["a", "b", "c"]);
});

test("getSchedulerStatus reports running state and active program count", () => {
  let st = getSchedulerStatus();
  assert.equal(st.running, false);
  assert.equal(st.runningSince, null);
  assert.equal(st.nextExecution, null);
  assert.equal(st.activePrograms, 1);
  startScheduler();
  st = getSchedulerStatus();
  assert.equal(st.running, true);
  assert.ok(st.runningSince, "runningSince set when started");
  assert.ok(st.nextExecution, "nextExecution set when running");
  stopScheduler();
});

test("each execution is recorded (start + finish) with metrics and status", () => {
  const res = executeProgram(program(), "manual");
  assert.equal(recorded.length, 1, "one finished record");
  assert.equal(res.programId, "p1");
  assert.equal(res.programName, "Prog");
  assert.equal(res.trigger, "manual");
  assert.equal(res.status, "completed");
  assert.equal(res.startTime, "T0");
  assert.equal(res.endTime, "T1");
  assert.equal(typeof res.durationMs, "number");
  assert.equal(res.customersEvaluated, 3);
});
