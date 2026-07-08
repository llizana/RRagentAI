# STORY-01 — Platform Health Center

## Epic

EPIC-08 — Platform Health

---

# Objective

Create the Platform Health Center.

The Platform Health Center provides administrators with a centralized view of the operational health of all platform components.

It enables administrators to quickly identify unhealthy services, degraded components and unavailable integrations.

The Platform Health Center never executes business operations.

It observes the operational status of the platform.

---

# Business Context

The Renewal & Retention Agent depends on multiple internal components working together.

Examples include:

* Monitoring Scheduler
* Customer Health Engine
* AI Agent
* Operational Work Queue
* Recovery Services
* Storage
* AI Provider

Administrators require a single place to verify that every component is operational.

---

# Scope

Implement:

* Platform Health Dashboard
* Component Status
* Health Indicators
* Last Health Check
* Component Details

Reuse:

* Existing platform services

Do not implement:

* Configuration
* Alerts
* Notifications
* Auto-recovery

---

# User Story

**As a**

Platform Administrator

**I want**

to verify the operational health of the platform

**So that**

I can detect problems before they affect Customer Success users.

---

# Health Components

Display the health of:

* Monitoring Scheduler
* Customer Health Engine
* AI Agent
* Operational Work Queue
* Recovery Services
* Local Storage
* AI Provider

Future releases may introduce additional components.

---

# Component Status

Supported values:

* Healthy
* Warning
* Critical
* Offline

Status represents operational availability only.

It never reflects business health.

---

# Platform Layout

```text
+--------------------------------------------------------------------+

                    Platform Health

---------------------------------------------------------------------

 Scheduler                 Healthy

 Customer Health Engine    Healthy

 AI Agent                  Healthy

 Work Queue                Healthy

 Recovery Services         Healthy

 Storage                   Healthy

 AI Provider               Healthy

---------------------------------------------------------------------

 Last Platform Check

---------------------------------------------------------------------

 Component Details

+--------------------------------------------------------------------+
```

---

# Health Information

Each component displays:

* Status
* Last Check
* Version
* Description

Selecting a component opens additional details.

---

# Technical Tasks

Create:

frontend/src/pages/BubuOperations/

PlatformHealth.jsx

Create reusable components:

frontend/src/components/health/

PlatformHealthCard.jsx

HealthStatusBadge.jsx

ComponentDetailsPanel.jsx

---

# Backend Impact

None.

The UI will consume the Platform Health API introduced in the next story.

---

# Acceptance Criteria

* Platform Health page loads successfully.
* All platform components are displayed.
* Component status is visible.
* Component details are available.
* Existing functionality remains unchanged.

---

# Out of Scope

Do not implement:

* Health API
* Automatic recovery
* Notifications
* Configuration changes

---

# Deliverables

* Platform Health page
* Health cards
* Component details
* Status indicators

---

# Definition of Done

Platform Administrators can inspect the operational health of every major platform component from a single workspace.

---

# Notes for AI Coding Assistants

The Platform Health Center is an operational dashboard.

It consumes health information.

It never executes business logic or administrative actions.

Reuse the existing visual design system introduced in previous stories.
