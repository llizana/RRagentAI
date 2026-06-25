# Implementation Roadmap

## Purpose

This document defines the implementation strategy for evolving the current Renewal & Retention Agent MVP.

The implementation must extend the existing application while preserving all current Customer Success functionality.

The Customer Health Engine is considered complete and becomes the foundation for all future capabilities.

The implementation follows an incremental approach.

Each phase must produce a working application.

---

# Current State

The current MVP already supports:

* Customer Health generation
* Customer Health Record
* Health Score
* Findings
* Recommendations
* Customer Timeline
* AI Chat
* Customer Success Workspace

These capabilities must remain operational throughout the implementation.

---

# Phase 1 – Introduce Monitoring Programs

## Objective

Allow administrators to define customer populations monitored by BUBU.

### Deliverables

* Monitoring Program domain model
* CRUD operations
* Program persistence
* Validation rules

### Backend

New module:

```text
MonitoringProgramService
```

Responsibilities:

* Create programs
* Update programs
* Delete programs
* Activate programs
* Deactivate programs

### Frontend

New Administration page:

```text
Monitoring Programs
```

---

# Phase 2 – Background Scheduler

## Objective

Execute Monitoring Programs automatically.

### Deliverables

* Scheduler
* Execution queue
* Background processing
* Execution history

### Backend

New modules:

```text
SchedulerService

ExecutionService

ExecutionHistoryService
```

Responsibilities:

* Execute active Monitoring Programs
* Prevent duplicate executions
* Retry failed executions
* Register execution history

The Scheduler never performs Customer Health analysis.

It delegates all evaluations to the Customer Health Engine.

---

# Phase 3 – Customer Health Automation

## Objective

Reuse the existing Customer Health Engine for autonomous execution.

### Deliverables

* Background evaluations
* Automatic Health Record updates
* Historical tracking

No analytical logic should be duplicated.

The existing Customer Health Engine must be reused.

---

# Phase 4 – Watchlist Generation

## Objective

Create a continuously updated customer priority list.

### Backend

New module:

```text
WatchlistService
```

Responsibilities:

* Prioritize customers
* Detect deterioration
* Detect recovery
* Group customers by urgency
* Publish operational watchlists

The Watchlist is generated exclusively from Customer Health Records.

---

# Phase 5 – BUBU Operations Center

## Objective

Provide operational visibility into the autonomous platform.

### Deliverables

Dashboard sections:

* Monitoring Programs
* Active Monitoring
* Watchlist
* Platform Activity
* Platform Health
* Configuration

The dashboard supervises BUBU.

It never performs Customer Health analysis.

---

# Phase 6 – Administrative APIs

Create a dedicated API namespace.

Examples:

```text
GET    /api/admin/programs

POST   /api/admin/programs

PUT    /api/admin/programs/{id}

DELETE /api/admin/programs/{id}

GET    /api/admin/watchlist

GET    /api/admin/activity

GET    /api/admin/platform

POST   /api/admin/run
```

Existing Customer Success APIs remain unchanged.

---

# Phase 7 – Workspace Integration

The application now contains two independent workspaces.

```text
Renewal & Retention Agent

├── Customer Success Workspace

└── BUBU Operations Center
```

Both workspaces share:

* Customer Health Engine
* Customer Health Records
* Recommendations
* Customer database

---

# Development Principles

## Principle 1

Never rewrite the Customer Health Engine.

Extend it.

---

## Principle 2

Preserve backward compatibility.

Existing functionality must continue to operate.

---

## Principle 3

Reuse existing services whenever possible.

Avoid duplicate business logic.

---

## Principle 4

Every new capability must integrate into the Customer Health Pipeline.

---

## Principle 5

The platform evolves incrementally.

Each implementation phase must produce a deployable application.

---

# Definition of Done

The MVP evolution is complete when:

* BUBU autonomously evaluates customer populations.
* Monitoring Programs are configurable.
* Customer Health is continuously updated.
* Watchlists are generated automatically.
* Administrators supervise BUBU through the Operations Center.
* Customer Success continues using the existing workspace without disruption.
* The Customer Health Engine remains the single analytical component of the platform.
