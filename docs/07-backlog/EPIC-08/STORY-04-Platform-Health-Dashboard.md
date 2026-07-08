# STORY-04 — Platform Health Dashboard

## Epic

EPIC-08 — Platform Health

---

# Objective

Create the Platform Health Dashboard.

The dashboard provides a real-time operational overview of the health of every major platform component.

It allows Platform Administrators to immediately identify unhealthy components and investigate their operational status.

The dashboard consumes the Platform Health API.

It never performs health evaluations itself.

---

# Business Context

The Renewal & Retention Agent is composed of multiple autonomous services.

The Platform Health Dashboard provides a consolidated operational view of those services and enables administrators to detect degraded or unavailable components before they impact business operations.

---

# Scope

Implement:

* Overall Platform Status
* Component Health Cards
* Component Details
* Health Summary
* Manual Refresh

Reuse:

* Platform Health API
* Platform Health Service

Do not implement:

* Auto refresh
* Alert notifications
* Configuration management

---

# User Story

**As a**

Platform Administrator

**I want**

to visualize the operational health of the platform

**So that**

I can quickly identify unhealthy services.

---

# Dashboard Layout

```text
+-----------------------------------------------------------------------+

                         Platform Health

--------------------------------------------------------------------------

 Overall Status

--------------------------------------------------------------------------

 Healthy      Warning      Critical      Offline

--------------------------------------------------------------------------

 Component Health

--------------------------------------------------------------------------

 Scheduler

 Customer Health Engine

 AI Agent

 Operational Work Queue

 Recovery Services

 Storage

 AI Provider

--------------------------------------------------------------------------

 Component Details

+-----------------------------------------------------------------------+
```

---

# Overall Status

Display:

* Platform Status
* Last Health Check
* Total Components

Status badge:

* Healthy
* Warning
* Critical
* Offline

---

# Health Summary Cards

Display:

* Healthy Components
* Warning Components
* Critical Components
* Offline Components

---

# Component Health Cards

Each component displays:

* Name
* Status
* Version
* Last Check

Selecting a component displays additional information.

---

# Component Details

Display:

* Description
* Current Status
* Last Successful Check
* Last Failed Check
* Version

Read-only.

---

# Refresh

Provide a manual refresh button.

Refresh retrieves the latest health information from the Platform Health API.

---

# Technical Tasks

Create:

```text
frontend/src/components/health/

PlatformHealthSummary.jsx

ComponentHealthGrid.jsx

ComponentHealthCard.jsx

ComponentHealthDetails.jsx
```

Enhance:

```text
frontend/src/pages/BubuOperations/

PlatformHealth.jsx
```

---

# Integration

Consume:

```http
GET /api/admin/platform-health

GET /api/admin/platform-health/components

GET /api/admin/platform-health/components/{componentId}

GET /api/admin/platform-health/summary
```

Reuse the existing Platform Health API.

---

# Backend Impact

None.

All required APIs already exist.

---

# Frontend Impact

Create reusable Platform Health components.

Do not duplicate Platform Health logic in the frontend.

---

# UI Guidelines

Use:

* Health badges
* Cards
* Icons
* Readable layouts

Avoid:

* Complex graphs
* Technical logs
* Developer-oriented terminology

The dashboard should be understandable by operational users.

---

# Acceptance Criteria

* Dashboard loads successfully.
* Platform Status is displayed.
* Component Health is displayed.
* Component Details are available.
* Manual Refresh works correctly.
* Existing functionality remains unchanged.

---

# Out of Scope

Do not implement:

* Automatic Refresh
* Notifications
* Auto Recovery
* Configuration Management

---

# Deliverables

* Platform Health Dashboard
* Health Summary
* Component Cards
* Component Details
* Manual Refresh

---

# Definition of Done

Platform Administrators can determine the health of the entire platform from a single dashboard and inspect individual components when required.

---

# Notes for AI Coding Assistants

Reuse the existing Platform Health API.

The dashboard is a visualization layer only.

Do not implement health calculations in the frontend.

Reuse the existing UI design language established in previous administrative dashboards.
