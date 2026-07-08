import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MonitoringProgram,
  MonitoringProgramValidationError,
  ProgramStatus,
  EvaluationFrequency,
  Priority,
} from "./MonitoringProgram.js";

const validData = () => ({
  name: "Strategic Accounts",
  evaluationFrequency: EvaluationFrequency.DAILY,
  selectionCriteria: { customerSegment: "strategic" },
});

test("create() builds a valid program with defaults and metadata", () => {
  const p = MonitoringProgram.create(validData());
  assert.equal(p.name, "Strategic Accounts");
  assert.equal(p.status, ProgramStatus.DRAFT, "defaults to draft");
  assert.equal(p.priority, Priority.MEDIUM, "defaults to medium");
  assert.ok(p.id, "generates an id");
  assert.ok(p.createdAt && p.updatedAt, "sets timestamps");
  assert.equal(p.isValid(), true);
});

test("create() trims name/description", () => {
  const p = MonitoringProgram.create({ ...validData(), name: "  Enterprise  ", description: "  big  " });
  assert.equal(p.name, "Enterprise");
  assert.equal(p.description, "big");
});

test("name is required", () => {
  assert.throws(
    () => MonitoringProgram.create({ ...validData(), name: "   " }),
    (err) => err instanceof MonitoringProgramValidationError && err.errors.includes("name is required"),
  );
});

test("evaluationFrequency is required", () => {
  const p = new MonitoringProgram({ name: "X", selectionCriteria: { customerType: "b2b" } });
  assert.ok(p.validate().includes("evaluationFrequency is required"));
});

test("evaluationFrequency must be a known value", () => {
  const p = new MonitoringProgram({ ...validData(), evaluationFrequency: "yearly" });
  assert.ok(p.validate().some((e) => e.startsWith("evaluationFrequency must be one of")));
});

test("at least one selection criterion is required", () => {
  const empty = new MonitoringProgram({ name: "X", evaluationFrequency: EvaluationFrequency.WEEKLY, selectionCriteria: {} });
  assert.ok(empty.validate().includes("at least one selection criterion is required"));
  // criterios con valor vacío no cuentan
  const blank = new MonitoringProgram({ name: "X", evaluationFrequency: EvaluationFrequency.WEEKLY, selectionCriteria: { customerSegment: "", customRules: [] } });
  assert.ok(blank.validate().includes("at least one selection criterion is required"));
});

test("status must be valid", () => {
  const p = new MonitoringProgram({ ...validData(), status: "paused" });
  assert.ok(p.validate().some((e) => e.startsWith("status must be one of")));
});

test("priority must be valid", () => {
  const p = new MonitoringProgram({ ...validData(), priority: "urgent" });
  assert.ok(p.validate().some((e) => e.startsWith("priority must be one of")));
});

test("create() throws aggregating multiple errors", () => {
  try {
    MonitoringProgram.create({ name: "", selectionCriteria: {} });
    assert.fail("should have thrown");
  } catch (err) {
    assert.ok(err instanceof MonitoringProgramValidationError);
    assert.ok(err.errors.length >= 3, "name + frequency + criteria errors");
  }
});

test("update() applies changes, bumps updatedAt and revalidates", async () => {
  const p = MonitoringProgram.create(validData());
  const before = p.updatedAt;
  await new Promise((r) => setTimeout(r, 2));
  p.update({ status: ProgramStatus.ACTIVE, priority: Priority.HIGH });
  assert.equal(p.status, ProgramStatus.ACTIVE);
  assert.equal(p.priority, Priority.HIGH);
  assert.notEqual(p.updatedAt, before, "updatedAt changed");
});

test("update() rejects invalid changes", () => {
  const p = MonitoringProgram.create(validData());
  assert.throws(() => p.update({ evaluationFrequency: "decade" }), MonitoringProgramValidationError);
});

test("update() cannot change id or createdAt", () => {
  const p = MonitoringProgram.create(validData());
  const { id, createdAt } = p;
  p.update({ id: "hacked", createdAt: "1999-01-01", status: ProgramStatus.INACTIVE });
  assert.equal(p.id, id, "id unchanged");
  assert.equal(p.createdAt, createdAt, "createdAt unchanged");
});

test("toJSON() returns a plain serializable object", () => {
  const p = MonitoringProgram.create(validData());
  const json = p.toJSON();
  assert.deepEqual(Object.keys(json).sort(), [
    "createdAt", "description", "evaluationFrequency", "id", "name",
    "priority", "selectionCriteria", "status", "updatedAt",
  ]);
  assert.equal(JSON.parse(JSON.stringify(json)).name, "Strategic Accounts");
});
