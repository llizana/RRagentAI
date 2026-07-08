# STORY-01 — Scheduler Service

## Epic

EPIC-03 — Monitoring Scheduler

---

# Objective

Implement the Scheduler Service responsible for orchestrating the execution of Monitoring Programs.

The Scheduler is the operational heartbeat of BUBU.

Its responsibility is deciding **when** Monitoring Programs should execute.

It never performs Customer Health analysis.

---

# Business Context

Monitoring Programs define which customer populations should be evaluated.

However, they do not execute themselves.

The Scheduler continuously monitors active Monitoring Programs and triggers Customer Health evaluations according to their configured schedule.

---

# Scope

Implement:

* Scheduler Service
* Program execution loop
* Program eligibility evaluation
* Manual execution support
* Scheduler lifecycle

Do not implement:

* Execution History
* REST API
* Dashboard
* Watchlist
* Customer Health logic

---

# User Story

**As a**

Platform Administrator

**I want**

BUBU to execute Monitoring Programs automatically

**So that**

Customer Health Intelligence is continuously generated without manual intervention.

---

# Responsibilities

The Scheduler Service shall:

* Load active Monitoring Programs.
* Determine which programs are due.
* Trigger Customer Health evaluations.
* Skip inactive programs.
* Prevent duplicate executions.

The Scheduler is an orchestrator only.

---

# Execution Flow

```text
Scheduler Starts

↓

Load Active Monitoring Programs

↓

Evaluate Execution Schedule

↓

Program Ready?

↓

Yes

↓

Invoke Customer Health Engine

↓

Continue with Next Program

↓

Scheduler Sleeps

↓

Repeat
```

---

# Technical Tasks

Create:

```text
backend/src/lib/scheduler/

schedulerService.js
```

Responsibilities:

* Start Scheduler
* Stop Scheduler
* Execute Monitoring Program
* Evaluate execution interval
* Invoke Customer Health Engine

---

# Integration

Reuse:

```text
analysis.js
```

The Scheduler must never calculate:

* Health Score
* Recommendations
* Findings

Those remain responsibilities of the Customer Health Engine.

---

# Backend Impact

Create:

```text
backend/src/lib/scheduler/

schedulerService.js
```

No persistence yet.

No APIs yet.

---

# Configuration

The Scheduler should support:

* Enabled / Disabled
* Execution Interval
* Manual Trigger

Configuration values may initially be hardcoded for the MVP.

Future stories will move them to Platform Configuration.

---

# Acceptance Criteria

* Scheduler starts successfully.
* Active Monitoring Programs are detected.
* Eligible programs are executed.
* Inactive programs are ignored.
* Customer Health Engine is invoked correctly.
* Existing functionality remains unchanged.

---

# Out of Scope

Do not implement:

* Execution History
* Dashboard
* Platform Activity
* REST APIs
* Retry mechanism
* Notifications

---

# Deliverables

* Scheduler Service
* Scheduler lifecycle
* Monitoring Program execution
* Customer Health Engine integration

---

# Definition of Done

The Scheduler can automatically execute active Monitoring Programs without affecting the Customer Success Workspace.

---

# Notes for AI Coding Assistants

The Scheduler is not an analytical component.

Its responsibility is orchestration.

Never duplicate Customer Health logic inside the Scheduler.

The Scheduler determines **when** evaluations occur.

The Customer Health Engine determines **how** customer health is calculated.
