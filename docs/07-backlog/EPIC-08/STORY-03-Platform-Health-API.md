# STORY-03 — Platform Health API

## Epic

EPIC-08 — Platform Health

---

# Objective

Expose the operational health of the platform through a REST API that can be consumed by the BUBU Operations Center.

The Platform Health API provides a unified view of all platform components and their current operational status.

The API is read-only.

It never changes platform state.

---

# Business Context

Platform Administrators require real-time visibility into the operational health of the Renewal & Retention Agent.

The Platform Health API centralizes this information and makes it available to all administrative interfaces.

---

# Scope

Implement:

* Platform Health endpoint
* Component Health endpoint
* Health Summary endpoint

Reuse:

* Platform Health Service

Do not implement:

* Health modification
* Configuration updates
* Auto recovery

---

# User Story

**As a**

Platform Administrator

**I want**

to retrieve Platform Health information through REST APIs

**So that**

the Operations Center can present real-time operational health.

---

# API Endpoints

## Overall Platform Health

```http
GET /api/admin/platform-health
```

Returns:

* Overall Platform Status
* Last Evaluation
* Component Count
* Healthy Components
* Warning Components
* Critical Components
* Offline Components

---

## Component Health

```http
GET /api/admin/platform-health/components
```

Returns all monitored platform components.

---

## Component Details

```http
GET /api/admin/platform-health/components/{componentId}
```

Returns detailed information for a single component.

---

## Health Summary

```http
GET /api/admin/platform-health/summary
```

Returns operational summary information for dashboard widgets.

---

# Response Model

Overall Platform Health

```json
{
  "status": "Healthy",
  "lastCheck": "2026-06-24T10:15:30Z",
  "components": 7,
  "healthy": 7,
  "warning": 0,
  "critical": 0,
  "offline": 0
}
```

---

Component Health

```json
{
  "component": "Monitoring Scheduler",
  "status": "Healthy",
  "version": "1.0.0",
  "lastCheck": "2026-06-24T10:15:30Z",
  "description": "Scheduler operating normally."
}
```

---

# Technical Tasks

Create:

```text
backend/src/routes/

platformHealth.js
```

Create:

```text
backend/src/lib/health/

platformHealthController.js
```

Responsibilities:

* Retrieve platform health
* Retrieve component health
* Return summary
* Validate requests

Business logic remains inside the Platform Health Service.

---

# Backend Impact

Create:

```text
backend/src/routes/platformHealth.js

backend/src/lib/health/platformHealthController.js
```

Register the routes using the existing routing mechanism.

---

# Frontend Impact

Create:

```text
frontend/src/services/

platformHealthApi.js
```

Expose:

* getPlatformHealth()
* getComponents()
* getComponent(componentId)
* getSummary()

---

# Error Handling

Supported responses:

* 200 OK
* 400 Bad Request
* 404 Not Found
* 500 Internal Server Error

Follow the existing API response conventions.

---

# Acceptance Criteria

* Overall Platform Health is available.
* Component Health is available.
* Component Details are available.
* Summary endpoint returns aggregated information.
* Existing APIs remain unchanged.

---

# Out of Scope

Do not implement:

* Health modification
* Configuration updates
* Alerting
* Notifications

---

# Deliverables

* Platform Health API
* Platform Health Controller
* Frontend API Service

---

# Definition of Done

Platform Health is accessible through a REST API and can be consumed by all administrative interfaces.

---

# Notes for AI Coding Assistants

The Platform Health API is read-only.

Reuse the Platform Health Service implemented in the previous story.

Do not duplicate health evaluation logic inside controllers.

Controllers should only orchestrate requests and responses.
