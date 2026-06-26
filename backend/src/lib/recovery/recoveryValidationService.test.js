import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  listValidations,
  getValidation,
  createValidation,
  RecoveryOutcome,
  __resetValidations,
} from "./recoveryValidationService.js";

beforeEach(() => __resetValidations());
after(() => __resetValidations());

test("createValidation stores outcome + metadata", () => {
  const v = createValidation("c1", { outcome: RecoveryOutcome.SUCCESSFULLY_RECOVERED, executiveSummary: "renewed", lessonsLearned: "act fast", validatedBy: "leo" });
  assert.ok(v.id);
  assert.equal(v.outcome, RecoveryOutcome.SUCCESSFULLY_RECOVERED);
  assert.equal(v.executiveSummary, "renewed");
  assert.equal(v.lessonsLearned, "act fast");
  assert.equal(v.validatedBy, "leo");
  assert.ok(v.validationDate);
});

test("createValidation rejects an invalid outcome", () => {
  assert.throws(() => createValidation("c1", { outcome: "Bogus" }), /invalid outcome/);
  assert.throws(() => createValidation("c1", {}), /invalid outcome/);
});

test("getValidation returns the most recent validation", () => {
  createValidation("c1", { outcome: RecoveryOutcome.MONITORING_REQUIRED });
  const latest = createValidation("c1", { outcome: RecoveryOutcome.SUCCESSFULLY_RECOVERED });
  assert.equal(getValidation("c1").id, latest.id);
  assert.equal(getValidation("c1").outcome, RecoveryOutcome.SUCCESSFULLY_RECOVERED);
});

test("listValidations preserves the full history (append-only), newest first", () => {
  createValidation("c1", { outcome: RecoveryOutcome.MONITORING_REQUIRED });
  createValidation("c2", { outcome: RecoveryOutcome.ESCALATED });
  createValidation("c1", { outcome: RecoveryOutcome.SUCCESSFULLY_RECOVERED });
  const history = listValidations("c1");
  assert.equal(history.length, 2, "both validations kept");
  assert.equal(history[0].outcome, RecoveryOutcome.SUCCESSFULLY_RECOVERED);
});

test("getValidation is null when none exist", () => {
  assert.equal(getValidation("nobody"), null);
});
