# STORY-03 — BUBU Dashboard Skeleton

## Epic

EPIC-01 — BUBU Operations Center Foundation

---

# Objective

Create the visual skeleton of the **BUBU Operations Center Dashboard**.

The objective of this story is to define the permanent structure of the administrative dashboard that will progressively be populated by future Epics.

This story introduces layout only.

No business data is displayed.

---

# Business Context

The BUBU Operations Center is the command center of the autonomous Customer Health Intelligence Platform.

When an administrator opens the dashboard, they should immediately understand what areas of the platform are available.

Business information will be introduced incrementally in future stories and Epics.

---

# Scope

Implement:

* Dashboard page structure.
* Dashboard sections.
* Card layout.
* Responsive grid.
* Empty states.
* Section titles.

Do not implement:

* APIs.
* Business data.
* Charts.
* Metrics.
* Monitoring Programs.
* Scheduler.
* Watchlist.

---

# User Story

**As a**

Platform Administrator

**I want**

a structured dashboard

**So that**

I have a single place from which to supervise the BUBU platform.

---

# Dashboard Structure

The dashboard shall contain the following sections.

```text
+--------------------------------------------------------------------+

                    BUBU Operations Center

---------------------------------------------------------------------

 Customer Health Queue

---------------------------------------------------------------------

 Active Monitoring Programs

---------------------------------------------------------------------

 Scheduler Status

---------------------------------------------------------------------

 Platform Activity

---------------------------------------------------------------------

 Platform Health

---------------------------------------------------------------------

 AI Providers

+--------------------------------------------------------------------+
```

Each section is represented by a reusable dashboard card.

---

# Dashboard Cards

Create the following cards.

## Customer Health Queue

Displays:

Placeholder only.

Future Epic:

Watchlist.

---

## Active Monitoring Programs

Displays:

Placeholder only.

Future Epic:

Monitoring Programs.

---

## Scheduler Status

Displays:

Placeholder only.

Future Epic:

Monitoring Scheduler.

---

## Platform Activity

Displays:

Placeholder only.

Future Epic:

Platform Activity.

---

## Platform Health

Displays:

Placeholder only.

Future Epic:

Platform Health.

---

## AI Providers

Displays:

Placeholder only.

Future Epic:

Platform Configuration.

---

# Technical Tasks

Create reusable dashboard components.

Suggested structure:

```text
frontend/src/components/dashboard/

DashboardGrid.jsx

DashboardCard.jsx

DashboardSection.jsx

EmptyState.jsx
```

The dashboard page composes these reusable components.

---

# Implementation Context

Review the existing application before implementation.

Reuse:

* Existing Card components.
* Existing Typography.
* Existing Theme.
* Existing Layout.
* Existing Responsive Grid (if available).

Do not introduce a second visual design.

---

# UI Guidelines

Each dashboard card shall contain:

* Title
* Short description
* Placeholder content
* Future status indicator

Example:

```text
------------------------------------------------

Customer Health Queue

Customers requiring attention.

(No information available yet.)

------------------------------------------------
```

The visual hierarchy should remain clean and consistent.

---

# Backend Impact

None.

---

# API Impact

None.

---

# Data Model Impact

None.

---

# Acceptance Criteria

* Dashboard renders successfully.
* Six dashboard cards are displayed.
* Layout is responsive.
* Cards are reusable.
* Existing application remains unchanged.

---

# Out of Scope

This story must not implement:

* Customer Health Queue
* Monitoring Programs
* Scheduler
* Platform Activity
* Platform Health
* Configuration
* APIs
* Charts
* Metrics

---

# Deliverables

The implementation should include:

* Dashboard layout.
* Dashboard grid.
* Dashboard cards.
* Empty states.
* Responsive design.

---

# Definition of Done

The story is complete when:

* The dashboard displays all predefined sections.
* Every section is represented by a reusable component.
* The layout adapts correctly to different screen sizes.
* Existing Customer Success functionality continues working.
* No backend changes are required.

---

# Notes for AI Coding Assistants

This dashboard is the permanent administrative shell of the BUBU Operations Center.

The layout created in this story will be reused throughout the lifetime of the product.

Do not use mock business data.

Display only structural placeholders.

Future stories will progressively replace each placeholder with live operational information.
