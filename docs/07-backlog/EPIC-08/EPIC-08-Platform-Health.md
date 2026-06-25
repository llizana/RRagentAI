# EPIC-08 — Platform Health

## Objective

Provide operational monitoring for the Renewal & Retention platform.

Platform Health reports the current state of the technical platform rather than customer information.

---

# Business Value

Administrators need immediate visibility into the operational health of BUBU.

Platform Health answers questions such as:

* Is the Scheduler running?
* Is the AI provider available?
* Are APIs responding?
* Are background jobs healthy?
* Are there pending executions?

---

# Scope

Includes:

* Scheduler Health
* AI Provider Status
* API Status
* Queue Status
* Storage Status
* Performance Metrics

---

# User Story

**As a**

Platform Administrator

**I want**

to monitor the health of the platform

**So that**

I know whether BUBU is operating correctly.

---

# Dashboard

Platform Health contains:

* Overall Status
* Scheduler
* AI Provider
* Storage
* Background Jobs
* API Availability
* System Uptime

---

# Backend

Create:

```text
backend/src/lib/operations/

platformHealthService.js
```

Responsibilities:

* Execute health checks
* Aggregate platform status
* Publish health metrics

---

# APIs

```http
GET /api/admin/platform

GET /api/admin/platform/health

GET /api/admin/platform/status
```

---

# Frontend

New page:

Platform Health

Widgets:

* Status Cards
* Service Health
* Uptime
* Performance Indicators

---

# Acceptance Criteria

* Administrators can determine platform health in real time.
* Health checks execute successfully.
* Failures are clearly identified.

---

# Definition of Done

Platform Health accurately reflects the operational condition of BUBU.
