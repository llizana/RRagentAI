# STORY-04 — Administrative API Foundation

## Epic

EPIC-01 — BUBU Operations Center Foundation

---

# Objective

Create the initial backend foundation for the **BUBU Operations Center**.

This story introduces the administrative API that will support all future administrative capabilities.

The API initially returns only platform information.

No business functionality is implemented.

---

# Business Context

The BUBU Operations Center requires a dedicated backend interface independent from the Customer Success APIs.

Future administrative capabilities such as Monitoring Programs, Platform Activity and Platform Health will extend this API.

This story establishes that foundation.

---

# Scope

Implement:

* Administrative API route
* Admin controller
* Admin service
* Health endpoint
* Version endpoint

Do not implement:

* Monitoring Programs
* Scheduler
* Customer Health
* Watchlist
* Configuration
* Platform Activity

---

# User Story

**As a**

Platform Administrator

**I want**

the Operations Center to communicate with its own backend services

**So that**

future administrative capabilities can be implemented independently.

---

# Functional Requirements

Create a new API namespace.

```http
/api/admin
```

The initial endpoint returns platform information.

Example response:

```json
{
    "workspace": "BUBU Operations Center",
    "status": "online",
    "version": "MVP",
    "environment": "development"
}
```

---

# Technical Tasks

Create:

```text
backend/src/routes/

admin.js
```

Create:

```text
backend/src/lib/admin/

adminService.js
```

Responsibilities:

adminService.js

* Return platform information
* Return application version
* Return operational status

No business logic.

---

# API Endpoints

Implement:

```http
GET /api/admin
```

Future endpoints will be added in later stories.

---

# Implementation Context

Review existing routes.

Reuse:

* Existing Express configuration
* Existing middleware
* Existing error handling
* Existing response conventions

Do not create a second Express application.

---

# Backend Impact

Create:

```text
backend/src/routes/admin.js

backend/src/lib/admin/adminService.js
```

Register the route using the existing routing mechanism.

---

# Frontend Impact

Create:

```text
frontend/src/services/

adminApi.js
```

The service should expose:

* getPlatformInfo()

No page integration yet.

---

# API Contract

Request

```http
GET /api/admin
```

Response

```json
{
    "workspace": "BUBU Operations Center",
    "status": "online",
    "version": "MVP",
    "environment": "development"
}
```

---

# Acceptance Criteria

* The endpoint responds successfully.
* HTTP 200 is returned.
* The response follows the existing API conventions.
* No Customer Success endpoints are modified.
* The frontend service is created.

---

# Out of Scope

Do not implement:

* Monitoring Programs
* Scheduler
* Watchlist
* Customer Health
* Platform Health
* Configuration
* Authentication changes

---

# Deliverables

The implementation should include:

* Admin Route
* Admin Service
* Initial API
* Frontend API Service

---

# Definition of Done

The story is complete when:

* `/api/admin` responds successfully.
* The frontend can consume the endpoint.
* Existing APIs remain unchanged.
* No business logic has been introduced.

---

# Notes for AI Coding Assistants

This story establishes the administrative backend foundation.

Future stories will extend this API with Monitoring Programs, Scheduler, Platform Activity, Platform Health and Configuration.

Keep the implementation lightweight and consistent with the existing backend architecture.
