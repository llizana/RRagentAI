# EPIC-01 — BUBU Operations Center Foundation

## Objective

Introduce the BUBU Operations Center as a new administrative workspace within the existing Renewal & Retention Agent.

The objective of this Epic is to establish the foundation for BUBU administration without modifying the current Customer Success experience.

This Epic focuses on structure and navigation only.

No autonomous monitoring logic is implemented in this phase.

---

# Business Value

Today the platform allows Customer Success users to review Customer Health Intelligence.

However, there is no operational workspace for supervising BUBU itself.

This Epic introduces a dedicated administrative environment where future capabilities such as Monitoring Programs, Watchlists and Platform Health will be integrated.

---

# Scope

This Epic includes:

* Administrative workspace.
* Navigation.
* Dashboard layout.
* Placeholder widgets.
* Backend administrative endpoints.
* Role separation.

This Epic does not include:

* Monitoring Programs.
* Scheduler.
* Watchlist generation.
* Platform metrics.
* Background jobs.

These capabilities belong to future Epics.

---

# User Story

**As a**

Platform Administrator

**I want**

to access a dedicated BUBU Operations Center

**So that**

I can supervise the platform independently from Customer Success activities.

---

# Functional Requirements

The application shall provide a new workspace named:

```text
BUBU Operations Center
```

The workspace shall include:

* Dashboard
* Monitoring
* Activity
* Platform
* Configuration

Each page initially contains placeholder content.

Navigation must be functional.

---

# Navigation

The application now contains two workspaces.

```text
Renewal & Retention Agent

├── Customer Success
│
└── BUBU Operations Center
```

Switching workspaces must not affect application state.

---

# Dashboard Layout

The Operations Center dashboard contains six sections.

```text
+------------------------------------------------------+
| BUBU Operations Center                               |
+------------------------------------------------------+

 Monitoring Programs

 Active Monitoring

 Customer Health Queue

 Platform Activity

 Platform Health

 Configuration
```

During this Epic every section displays placeholder information.

No business data is required.

---

# Backend Changes

Create a new administrative route.

Example:

```http
GET /api/admin
```

Returns:

```json
{
  "workspace": "BUBU Operations Center",
  "version": "MVP",
  "status": "online"
}
```

Additional placeholder endpoints:

```http
GET /api/admin/activity

GET /api/admin/platform

GET /api/admin/watchlist
```

Responses may contain mock data.

Real implementations belong to future Epics.

---

# Frontend Changes

Create:

```text
pages/

BubuOperations/
```

Suggested structure:

```text
pages/

BubuOperations/

    Dashboard.jsx

    Monitoring.jsx

    Activity.jsx

    Platform.jsx

    Configuration.jsx
```

---

# Components

Create reusable components.

Examples:

```text
components/

AdminLayout

DashboardCard

SectionHeader

StatusBadge

EmptyState
```

These components will be reused throughout future Epics.

---

# Routing

Register a new application route.

Example:

```text
/admin
```

Navigation should allow switching between:

* Customer Success Workspace
* BUBU Operations Center

---

# API Integration

Use dedicated services.

Example:

```text
services/

adminApi.js
```

Do not consume backend APIs directly from React components.

---

# Files Expected

Backend

```text
backend/

src/

routes/

admin.js
```

Frontend

```text
frontend/

src/

pages/

BubuOperations/

components/

AdminLayout/

services/

adminApi.js
```

---

# Acceptance Criteria

* A new BUBU Operations Center is accessible.
* Navigation works correctly.
* Customer Success Workspace continues working.
* Dashboard displays placeholder widgets.
* Backend administrative endpoints respond successfully.
* Existing APIs remain unchanged.

---

# Out of Scope

This Epic does not implement:

* Customer Health generation
* Monitoring Programs
* Scheduler
* Watchlist
* Platform metrics
* Background processing

---

# Dependencies

None.

This is the first implementation Epic.

---

# Definition of Done

The Epic is complete when:

* The administrative workspace is available.
* Navigation is functional.
* Existing users experience no regressions.
* Placeholder pages are operational.
* Backend administrative routes are available.
* The application is deployable.

---

# Notes for AI Coding Assistants

Do not redesign the existing application.

Do not modify the Customer Success Workspace unless required for navigation.

Create the minimum foundation required for future Epics.

Future functionality will progressively replace the placeholder content introduced in this Epic.

---

# Implementation Notes (post-delivery)

Two decisions taken during implementation diverge from this Epic's original
assumptions and are recorded here. Full detail lives in
`docs/03-architecture/bubu-operations-center.md` (Implementation Notes).

1. **Routing.** The Epic assumed an existing routing solution to extend.
   The application had none, so **react-router-dom v6** was introduced
   (STORY-02) to meet the URL / direct-link / browser back-forward
   requirements. The Operations Center lives under `/admin/*`.

2. **Two administrative surfaces.** A pre-existing pool-admin workspace
   ("Centro de BUBU") was retained at `/centro-bubu` and coexists with the
   new Operations Center at `/admin/*`. Consolidating both into a single
   administrative source of truth is a known follow-up for a later story.
