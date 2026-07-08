# STORY-03 — Scheduler API

## Epic

EPIC-03 — Monitoring Scheduler

---

# Objective

Expose administrative REST APIs that allow the BUBU Operations Center to monitor and control the Monitoring Scheduler.

The Scheduler API provides operational visibility and manual control over background execution.

The API does not perform Customer Health analysis.

---

# Business Context

BUBU executes Monitoring Programs automatically.

Platform Administrators require the ability to:

* Verify whether the Scheduler is running.
* Start or stop the Scheduler.
* Execute Monitoring Programs manually.
* Review recent executions.

These capabilities are administrative only.

---

# Scope

Implement:

* Scheduler status endpoint.
* Scheduler control endpoints.
* Execution history endpoint.
* Manual execution endpoint.

Do not implement:

* Dashboard.
* Charts.
* Notifications.
* Scheduler configuration.

---

# User Story

**As a**

Platform Administrator

**I want**

to monitor and control the Scheduler

**So that**

I can supervise BUBU's background execution.

---

# API Endpoints

## Scheduler Status

```http
GET /api/admin/scheduler
```

Returns:

* Scheduler Status
* Running Since
* Next Execution
* Active Monitoring Programs

---

## Start Scheduler

```http
POST /api/admin/scheduler/start
```

Starts the Scheduler if it is stopped.

---

## Stop Scheduler

```http
POST /api/admin/scheduler/stop
```

Stops the Scheduler gracefully.

---

## Manual Execution

```http
POST /api/admin/programs/:id/run
```

Executes a Monitoring Program immediately.

The Scheduler records the execution as:

```text
Trigger Source = Manual
```

---

## Execution History

```http
GET /api/admin/executions
```

Returns recent Scheduler executions.

Supports future pagination.

---

## Execution Details

```http
GET /api/admin/executions/:id
```

Returns the complete execution record.

---

# Technical Tasks

Create:

```text
backend/src/routes/

scheduler.js
```

Create:

```text
backend/src/lib/scheduler/

schedulerController.js
```

Responsibilities:

* Expose Scheduler operations.
* Validate requests.
* Delegate work to Scheduler Service.
* Return standardized responses.

Business logic remains inside Scheduler Service.

---

# Integration

Reuse:

```text
schedulerService.js

executionHistoryService.js
```

Do not duplicate scheduling logic.

---

# Error Handling

Supported responses:

* 200 OK
* 400 Bad Request
* 404 Not Found
* 500 Internal Server Error

Errors should follow the existing backend response format.

---

# Backend Impact

New Route:

```text
backend/src/routes/scheduler.js
```

New Controller:

```text
backend/src/lib/scheduler/schedulerController.js
```

No changes to Customer APIs.

---

# Frontend Impact

No UI implementation in this story.

The API will be consumed in STORY-04.

---

# Acceptance Criteria

* Scheduler status is available.
* Scheduler can be started.
* Scheduler can be stopped.
* Monitoring Programs can be executed manually.
* Execution History is accessible.
* Existing APIs remain unchanged.

---

# Out of Scope

Do not implement:

* Dashboard widgets.
* Charts.
* Monitoring configuration.
* Notifications.
* Retry management.

---

# Deliverables

* Scheduler REST API.
* Scheduler Controller.
* Manual execution endpoint.
* Execution History endpoint.

---

# Definition of Done

The Scheduler can be monitored and controlled through REST APIs.

The API is ready to be consumed by the BUBU Operations Center.

---

# Notes for AI Coding Assistants

The Scheduler API exposes operational capabilities only.

Business intelligence remains inside the Customer Health Engine.

The Scheduler API should remain lightweight, predictable and consistent with the existing backend architecture.
