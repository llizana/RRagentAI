# EPIC-04 — Customer Health Intelligence

## Objective

Extend the Customer Health Engine to continuously generate actionable Customer Health Intelligence after every evaluation.

This Epic transforms analytical results into business intelligence that can be consumed by the rest of the platform.

Customer Health Intelligence becomes the central source of truth for operational decision making.

---

# Business Value

A Health Score alone has limited business value.

Customer Success needs to understand:

* What changed.
* Why it changed.
* What requires attention.
* Whether customer health is improving or deteriorating.

This Epic converts Customer Health evaluations into explainable business intelligence.

---

# Scope

This Epic includes:

* Customer Health change detection.
* Health Event generation.
* Deterioration detection.
* Improvement detection.
* Recommendation generation.
* Customer Health Timeline updates.
* Health Intelligence publication.

This Epic does not prioritize customers.

Prioritization belongs to the Watchlist.

---

# User Story

**As a**

Customer Success Executive

**I want**

BUBU to explain what changed in my customer's health

**So that**

I immediately understand why the customer requires attention.

---

# Functional Requirements

After every Customer Health evaluation the system shall:

* Compare current and previous Customer Health.
* Detect significant changes.
* Generate Health Events.
* Update the Customer Health Timeline.
* Update Recommendations.
* Persist new Findings.
* Publish Customer Health Intelligence.

No manual intervention is required.

---

# Customer Health Intelligence Model

Every evaluation produces:

* Current Health Score
* Previous Health Score
* Health Trend
* Findings
* Recommendations
* Health Events
* Evaluation Timestamp

Customer Health Intelligence represents the complete operational picture of the customer.

---

# Health Change Detection

The engine shall detect events such as:

* Health deterioration
* Health improvement
* New billing issues
* New payment issues
* Consumption anomalies
* Contract risks
* SLA degradation
* Recommendation changes

Each detected event becomes part of the Customer Health Timeline.

---

# Customer Health Timeline

The Timeline is append-only.

Every evaluation creates a new Health Event.

Historical events are never modified.

This guarantees complete historical traceability.

---

# Backend Changes

Extend the existing Customer Health Engine.

The implementation must reuse:

```text
analysis.js
```

Possible supporting services:

```text
backend/src/lib/health/

healthEventService.js

healthTimelineService.js
```

These services organize Customer Health Intelligence.

They never replace the analytical engine.

---

# Persistence

Persist:

* Health Events
* Updated Timeline
* New Findings
* Recommendations
* Evaluation Metadata

Historical information must always be preserved.

---

# Administrative APIs

New endpoints may include:

```http
GET /api/customers/{id}/timeline

GET /api/customers/{id}/events

GET /api/customers/{id}/findings

GET /api/customers/{id}/recommendations
```

These APIs expose Customer Health Intelligence.

They do not execute evaluations.

---

# Frontend Changes

The Customer Success Workspace automatically benefits from this Epic.

Enhancements include:

* Richer Timeline
* Better Findings
* Updated Recommendations
* Historical Health Events
* Health Trend visualization

No new workspace is introduced.

Existing screens become richer.

---

# Customer Health Intelligence Flow

```text
Customer Health Evaluation
            │
            ▼
Compare Previous State
            │
            ▼
Detect Changes
            │
            ▼
Generate Health Events
            │
            ▼
Update Timeline
            │
            ▼
Generate Findings
            │
            ▼
Generate Recommendations
            │
            ▼
Publish Customer Health Intelligence
```

---

# Acceptance Criteria

* Customer Health changes are detected automatically.
* Health Events are generated.
* Customer Health Timeline is updated.
* Recommendations reflect the latest evaluation.
* Historical information is preserved.
* Existing Customer Success functionality continues working.

---

# Out of Scope

This Epic does not:

* Prioritize customers.
* Create operational queues.
* Generate Watchlists.
* Assign customer ownership.

Those capabilities belong to EPIC-05.

---

# Dependencies

Requires:

* EPIC-01 — BUBU Operations Center Foundation
* EPIC-02 — Monitoring Programs
* EPIC-03 — Monitoring Scheduler

---

# Definition of Done

The Epic is complete when:

* Every evaluation generates Customer Health Intelligence.
* Timeline updates are automatic.
* Health Events are persisted.
* Recommendations are refreshed.
* Customer Success can consume richer Customer Health information.
* The Customer Health Engine remains the only analytical component.

---

# Notes for AI Coding Assistants

Customer Health Intelligence is an extension of the Customer Health Engine.

Do not create a second analytical engine.

This Epic enriches the output of the existing engine.

The resulting Customer Health Intelligence becomes the input for future operational capabilities such as Watchlists, Notifications and Platform Analytics.
