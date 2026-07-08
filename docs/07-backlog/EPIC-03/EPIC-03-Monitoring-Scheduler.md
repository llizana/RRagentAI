# EPIC-03 — Monitoring Scheduler

## Objective

Introduce the Monitoring Scheduler responsible for executing Monitoring Programs automatically and triggering Customer Health evaluations.

The Scheduler transforms BUBU from a reactive assistant into a proactive autonomous agent.

Its responsibility is orchestration.

It never performs Customer Health analysis.

---

# Business Value

Customer Success should not manually decide which customers require evaluation.

Instead, BUBU continuously executes Monitoring Programs according to their configured schedules.

This enables proactive Customer Health Intelligence generation at scale.

The Scheduler is the operational heartbeat of the platform.

---

# Scope

This Epic includes:

* Background Scheduler
* Monitoring Program execution
* Execution history
* Job lifecycle
* Retry mechanism
* Administrative monitoring
* Scheduler APIs

This Epic does **not** include:

* Watchlist prioritization
* Platform dashboards
* Platform analytics

These capabilities belong to later Epics.

---

# User Story

**As a**

Platform Administrator

**I want**

BUBU to execute Monitoring Programs automatically

**So that**

Customer Health Intelligence is continuously generated without manual intervention.

---

# Functional Requirements

The Scheduler shall:

* Detect active Monitoring Programs.
* Execute programs according to their configured frequency.
* Select eligible customers.
* Invoke the Customer Health Engine.
* Record execution history.
* Record execution duration.
* Record execution result.
* Retry failed executions.
* Prevent duplicate executions.

---

# Scheduler Workflow

```text
Monitoring Program
        │
        ▼
Scheduler
        │
        ▼
Select Customer Population
        │
        ▼
Invoke Customer Health Engine
        │
        ▼
Update Customer Health Record
        │
        ▼
Persist Execution History
```

The Scheduler never evaluates customer health directly.

The Customer Health Engine remains the only analytical component.

---

# Execution Lifecycle

Every execution follows the same lifecycle.

```text
Pending

↓

Running

↓

Completed
```

Possible outcomes:

* Success
* Failed
* Cancelled
* Retried

Execution history must preserve every state transition.

---

# Backend Changes

Create a new module:

```text
backend/src/lib/scheduler/

schedulerService.js

executionHistoryService.js
```

Responsibilities:

## schedulerService.js

* Detect due Monitoring Programs
* Start executions
* Invoke Customer Health Engine
* Manage retries
* Prevent duplicate execution

## executionHistoryService.js

* Persist execution history
* Store execution metrics
* Record errors
* Support future auditing

---

# Customer Health Integration

The Scheduler must reuse the existing Customer Health Engine.

```text
Scheduler

↓

analysis.js

↓

Customer Health Record
```

The Scheduler never calculates:

* Health Score
* Findings
* Recommendations

Those responsibilities remain inside `analysis.js`.

---

# Persistence

Execution History should record:

* Execution ID
* Monitoring Program ID
* Start Time
* End Time
* Duration
* Status
* Customers Evaluated
* Customers Updated
* Error Message (if any)

The MVP may persist this information using JSON.

Future implementations may migrate to a database.

---

# Administrative APIs

Expose new endpoints.

```http
GET /api/admin/scheduler

GET /api/admin/executions

GET /api/admin/executions/{id}

POST /api/admin/programs/{id}/run

POST /api/admin/scheduler/start

POST /api/admin/scheduler/stop
```

These APIs are administrative only.

---

# Frontend Changes

Extend the BUBU Operations Center.

New pages:

* Scheduler Status
* Execution History

New dashboard widgets:

* Active Jobs
* Next Scheduled Execution
* Running Programs
* Last Execution
* Failed Executions

Initial implementation may display basic information only.

---

# Logging

Every execution must record:

* Program Name
* Trigger Source
* Start Time
* End Time
* Duration
* Result
* Number of Customers Evaluated
* Number of Customer Health Records Updated

Logging must support future troubleshooting.

---

# Error Handling

Scheduler failures must:

* Never stop the platform.
* Be isolated to the failing execution.
* Be logged.
* Be retryable.

A failed execution must not prevent future executions.

---

# Acceptance Criteria

* Active Monitoring Programs execute automatically.
* The Scheduler invokes the existing Customer Health Engine.
* Execution history is persisted.
* Duplicate executions are prevented.
* Manual execution through the administrative API is supported.
* Existing Customer Success functionality remains operational.

---

# Out of Scope

This Epic does not include:

* Customer prioritization
* Watchlist generation
* Operational dashboards
* Platform health metrics

Those capabilities belong to subsequent Epics.

---

# Dependencies

Requires:

* EPIC-01 — BUBU Operations Center Foundation
* EPIC-02 — Monitoring Programs

---

# Definition of Done

The Epic is complete when:

* Monitoring Programs execute automatically.
* Customer Health Engine is invoked successfully.
* Execution history is available.
* Scheduler APIs are operational.
* Customer Success workflows remain unaffected.
* The application is deployable.

---

# Notes for AI Coding Assistants

The Scheduler is an orchestration component.

It must never contain business intelligence.

Its only responsibility is deciding **when** Customer Health evaluations occur.

The Customer Health Engine remains responsible for **how** Customer Health is generated.

Maintain a strict separation between scheduling and analysis.
