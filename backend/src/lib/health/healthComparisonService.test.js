import { test } from "node:test";
import assert from "node:assert/strict";
import { compareHealth, HealthTrend, ChangeType } from "./healthComparisonService.js";

const rec = (healthScore, domainHealth = {}) => ({ healthScore, domainHealth });
const typesOf = (changes) => changes.map((c) => c.type);

test("no previous record → stable trend, null previous score, no changes", () => {
  const r = compareHealth(null, rec(80));
  assert.equal(r.previousHealthScore, null);
  assert.equal(r.healthScoreDelta, null);
  assert.equal(r.healthTrend, HealthTrend.STABLE);
  assert.deepEqual(r.changes, []);
});

test("score increase beyond threshold → improving + health_improved", () => {
  const r = compareHealth(rec(60), rec(80));
  assert.equal(r.previousHealthScore, 60);
  assert.equal(r.healthScoreDelta, 20);
  assert.equal(r.healthTrend, HealthTrend.IMPROVING);
  assert.ok(typesOf(r.changes).includes(ChangeType.HEALTH_IMPROVED));
});

test("score drop beyond threshold → deteriorating + health_deteriorated", () => {
  const r = compareHealth(rec(90), rec(70));
  assert.equal(r.healthTrend, HealthTrend.DETERIORATING);
  assert.ok(typesOf(r.changes).includes(ChangeType.HEALTH_DETERIORATED));
  const c = r.changes.find((x) => x.type === ChangeType.HEALTH_DETERIORATED);
  assert.equal(c.from, 90);
  assert.equal(c.to, 70);
});

test("sub-threshold score change with no domain change → stable + no_significant_change", () => {
  const r = compareHealth(rec(80), rec(83));
  assert.equal(r.healthTrend, HealthTrend.STABLE);
  assert.deepEqual(typesOf(r.changes), [ChangeType.NO_SIGNIFICANT_CHANGE]);
});

test("domain deterioration is detected (stable → critical)", () => {
  const r = compareHealth(rec(80, { Billing: "stable" }), rec(80, { Billing: "critical" }));
  const c = r.changes.find((x) => x.type === ChangeType.DOMAIN_DETERIORATED);
  assert.ok(c, "domain_deteriorated present");
  assert.equal(c.domain, "Billing");
  assert.equal(c.from, "stable");
  assert.equal(c.to, "critical");
});

test("domain improvement is detected (critical → stable / disappearing)", () => {
  const r = compareHealth(rec(80, { Support: "critical" }), rec(80, {}));
  const c = r.changes.find((x) => x.type === ChangeType.DOMAIN_IMPROVED);
  assert.ok(c, "domain_improved present");
  assert.equal(c.domain, "Support");
  assert.equal(c.from, "critical");
  assert.equal(c.to, "stable");
});

test("a newly appearing risky domain counts as deteriorated", () => {
  const r = compareHealth(rec(80, {}), rec(75, { Consumption: "warning" }));
  assert.ok(r.changes.some((c) => c.type === ChangeType.DOMAIN_DETERIORATED && c.domain === "Consumption"));
});

test("overall + domain changes can coexist", () => {
  const r = compareHealth(rec(90, { Billing: "stable" }), rec(70, { Billing: "warning" }));
  assert.equal(r.healthTrend, HealthTrend.DETERIORATING);
  const types = typesOf(r.changes);
  assert.ok(types.includes(ChangeType.HEALTH_DETERIORATED));
  assert.ok(types.includes(ChangeType.DOMAIN_DETERIORATED));
});
