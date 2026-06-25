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
  __resetScheduler,
} from "./schedulerService.js";

const HOUR = 60 * 60 * 1000;

// Reloj controlable e instrumentación inyectada.
let clock;
let programs;
let customers;
let evaluated; // ids evaluados (en orden)

function program(over = {}) {
  return { id: "p1", name: "Prog", status: "active", evaluationFrequency: "hourly", selectionCriteria: { x: 1 }, ...over };
}

beforeEach(() => {
  __resetScheduler();
  clock = 1_000_000;
  programs = [program()];
  customers = ["a", "b", "c"];
  evaluated = [];
  configureScheduler({
    intervalMs: 1000,
    now: () => clock,
    listActivePrograms: () => programs.filter((p) => p.status === "active"),
    selectCustomers: () => customers,
    evaluateCustomer: (id) => { evaluated.push(id); return true; },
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
  assert.equal(results[0].status, "success");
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
  assert.equal(res.status, "success");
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

test("runProgramNow returns null for unknown/inactive program", () => {
  assert.equal(runProgramNow("nope"), null);
});

test("executeProgram returns a summary with timing fields", () => {
  const res = executeProgram(program(), "manual");
  assert.equal(res.programId, "p1");
  assert.equal(res.programName, "Prog");
  assert.equal(typeof res.startedAt, "number");
  assert.equal(typeof res.endedAt, "number");
});
