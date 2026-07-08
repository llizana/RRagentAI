import { test } from "node:test";
import assert from "node:assert/strict";
import { calculatePriority, rankQueue, PriorityLevel } from "./priorityEngine.js";

test("MVP rules: level by health status + renewal window", () => {
  assert.equal(calculatePriority({ status: "Critical", daysToRenewal: 20 }).priority, PriorityLevel.CRITICAL);
  assert.equal(calculatePriority({ status: "Critical", daysToRenewal: 60 }).priority, PriorityLevel.HIGH);
  assert.equal(calculatePriority({ status: "Critical", daysToRenewal: null }).priority, PriorityLevel.HIGH);
  assert.equal(calculatePriority({ status: "Warning" }).priority, PriorityLevel.MEDIUM);
  assert.equal(calculatePriority({ status: "Stable" }).priority, PriorityLevel.LOW);
});

test("score increases with renewal proximity, trend, severity, revenue, tier", () => {
  const base = calculatePriority({ status: "Warning", daysToRenewal: null }).priorityScore;
  assert.ok(calculatePriority({ status: "Warning", daysToRenewal: 20 }).priorityScore > base, "renewal");
  assert.ok(calculatePriority({ status: "Warning", healthTrend: "deteriorating" }).priorityScore > base, "trend");
  assert.ok(calculatePriority({ status: "Warning", recommendationSeverity: "high" }).priorityScore > base, "severity");
  assert.ok(calculatePriority({ status: "Warning", annualValue: 2_000_000 }).priorityScore > base, "revenue");
  assert.ok(calculatePriority({ status: "Warning", tier: "enterprise" }).priorityScore > base, "tier");
});

test("level strictly dominates the ranking (Critical always first)", () => {
  const critical = { priority: "Critical", priorityScore: 0 };                 // mínimo
  const highLoaded = { priority: "High", priorityScore: 9999 };                // máximo posible
  const [first] = rankQueue([highLoaded, critical]);
  assert.equal(first.priority, "Critical");
});

test("rankQueue breaks ties within a level by score, without mutating input", () => {
  const input = [
    { id: "a", priority: "High", priorityScore: 320 },
    { id: "b", priority: "High", priorityScore: 360 },
    { id: "c", priority: "Medium", priorityScore: 999 },
  ];
  const ranked = rankQueue(input);
  assert.deepEqual(ranked.map((e) => e.id), ["b", "a", "c"]);
  assert.equal(input[0].id, "a", "input not mutated");
});

test("a fully-loaded Critical outranks any High", () => {
  const crit = calculatePriority({ status: "Critical", daysToRenewal: 10 });
  const high = calculatePriority({ status: "Critical", daysToRenewal: 80, healthTrend: "deteriorating", recommendationSeverity: "high", annualValue: 2_000_000, tier: "enterprise" });
  assert.equal(crit.priority, "Critical");
  assert.equal(high.priority, "High");
  assert.ok(crit.priorityScore > high.priorityScore, "critical base dominates");
});
