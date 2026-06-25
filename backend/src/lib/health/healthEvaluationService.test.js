import { test } from "node:test";
import assert from "node:assert/strict";
import { buildHealthRecord } from "./healthEvaluationService.js";

/** Helper: history con dominios controlados para forzar señales conocidas. */
function history(domain_health, over = {}) {
  return { customer_id: "c1", customer_name: "Acme", domain_health, ...over };
}

const HEALTHY = history({
  consumption: { rollup_monthly: [{ consumed: 100, reliable: true, period: "2026-01" }, { consumed: 100, reliable: true, period: "2026-02" }] },
  billing: { invoices: [], disputes: [] },
  support: { tickets: [] },
  provisioning: { days_to_renewal: 400 },
});

test("healthy customer → score 100, Stable, no domain risk", () => {
  const r = buildHealthRecord(HEALTHY);
  assert.equal(r.healthScore, 100);
  assert.equal(r.status, "Stable");
  assert.deepEqual(r.domainHealth, {});
  assert.equal(r.customerId, "c1");
  assert.equal(r.customerName, "Acme");
  assert.ok(r.evaluatedAt && !Number.isNaN(new Date(r.evaluatedAt).getTime()));
});

test("critical customer (3 high signals) → low score, Critical, domains critical", () => {
  const r = buildHealthRecord(history({
    consumption: { rollup_monthly: [{ consumed: 100, reliable: true, period: "2026-01" }, { consumed: 50, reliable: true, period: "2026-02" }] },
    billing: { invoices: [{ days_overdue: 45 }], disputes: [] },
    support: { tickets: [{ severity: "critical", status: "open" }, { severity: "critical", status: "open" }] },
    provisioning: { days_to_renewal: 400 },
  }));
  assert.equal(r.status, "Critical");
  assert.equal(r.healthScore, 25, "100 - 3*25");
  assert.equal(r.domainHealth.Consumption, "critical");
  assert.equal(r.domainHealth.Billing, "critical");
  assert.equal(r.domainHealth.Support, "critical");
});

test("warning customer (one medium signal) → score 88, Warning", () => {
  const r = buildHealthRecord(history({
    consumption: { rollup_monthly: [{ consumed: 100, reliable: true, period: "2026-01" }, { consumed: 100, reliable: true, period: "2026-02" }] },
    billing: { invoices: [], disputes: [{ status: "open" }] },
    support: { tickets: [] },
    provisioning: { days_to_renewal: 400 },
  }));
  assert.equal(r.status, "Warning");
  assert.equal(r.healthScore, 88, "100 - 12");
  assert.equal(r.domainHealth.Billing, "warning");
});

test("data-quality (low) signal penalizes slightly but domain stays stable", () => {
  const r = buildHealthRecord(history({
    consumption: { rollup_monthly: [{ consumed: 100, reliable: true, period: "2026-01" }, { consumed: 90, reliable: false, period: "2026-02" }, { consumed: 80, reliable: false, period: "2026-03" }] },
    billing: { invoices: [], disputes: [] },
    support: { tickets: [] },
    provisioning: { days_to_renewal: 400 },
  }));
  assert.equal(r.status, "Stable");
  assert.equal(r.healthScore, 96, "100 - 4 (low)");
  assert.equal(r.domainHealth.Consumption, "stable");
});

test("domain status is worst-wins when a domain has multiple severities", () => {
  // Consumo: caída confiable (high) + lecturas recientes no confiables (low) → critical.
  const r = buildHealthRecord(history({
    consumption: { rollup_monthly: [
      { consumed: 100, reliable: true, period: "2026-01" },
      { consumed: 50, reliable: true, period: "2026-02" },
      { consumed: 40, reliable: false, period: "2026-03" },
      { consumed: 30, reliable: false, period: "2026-04" },
    ] },
    billing: { invoices: [], disputes: [] },
    support: { tickets: [] },
    provisioning: { days_to_renewal: 400 },
  }));
  assert.equal(r.domainHealth.Consumption, "critical", "high beats low");
  assert.equal(r.status, "Critical", "a high signal forces Critical");
  assert.equal(r.healthScore, 71, "100 - (25 high + 4 low)");
});

test("healthScore never goes below 0", () => {
  const tickets = Array.from({ length: 10 }, () => ({ severity: "critical", status: "open", sla_breached: true }));
  const r = buildHealthRecord(history({
    consumption: { rollup_monthly: [{ consumed: 100, reliable: true, period: "2026-01" }, { consumed: 10, reliable: true, period: "2026-02" }] },
    billing: { invoices: [{ days_overdue: 90 }], disputes: [{ status: "open" }] },
    support: { tickets },
    provisioning: { days_to_renewal: 30 },
  }));
  assert.ok(r.healthScore >= 0);
  assert.equal(r.status, "Critical");
});
