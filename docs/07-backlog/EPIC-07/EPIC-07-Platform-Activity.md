# EPIC-07 — Platform Activity

## Objective

Provide complete operational visibility into BUBU's autonomous activities.

The Platform Activity workspace allows administrators to understand what BUBU is doing, what it has completed, and whether any action requires attention.

Platform Activity is an operational audit trail.

It never performs Customer Health analysis.

---

# Business Value

BUBU continuously executes Monitoring Programs, evaluates customers and generates Customer Health Intelligence.

Administrators require operational transparency to answer questions such as:

* What is BUBU doing right now?
* Which Monitoring Programs executed today?
* How many customers were evaluated?
* Were there any execution failures?
* Which customers were updated?

Platform Activity provides this operational visibility.

---

# Scope

This Epic includes:

* Execution History
* Recent Activities
* Background Jobs
* Execution Logs
* Operational Metrics
* Activity Dashboard

---

# User Story

**As a**

Platform Administrator

**I want**

to monitor BUBU's activity

**So that**

I understand how the platform is operating.

---

# Dashboard Sections

The Activity Dashboard includes:

* Running Jobs
* Completed Jobs
* Failed Jobs
* Recent Evaluations
* Customer Health Updates
* Watchlist Updates
* AI Requests
* Scheduler Activity

---

# Backend Changes

Create:

```text
backend/src/lib/operations/

activityService.js

executionLogService.js
```

Responsibilities:

* Store execution logs
* Aggregate activity metrics
* Retrieve execution history
* Publish operational events

---

# Administrative APIs

```http
GET /api/admin/activity

GET /api/admin/activity/jobs

GET /api/admin/activity/logs

GET /api/admin/activity/recent
```

---

# Frontend Changes

New page:

Platform Activity

Capabilities:

* Activity Timeline
* Execution Log Viewer
* Running Jobs
* Filters
* Search

---

# Acceptance Criteria

* Platform Activity displays BUBU operations.
* Execution history is searchable.
* Running and failed jobs are visible.
* Existing functionality remains unchanged.

---

# Definition of Done

Administrators can understand what BUBU has done, is doing and recently completed.
