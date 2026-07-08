# STORY-04 — Activity Dashboard

## Epic

EPIC-07 — Platform Activity

---

# Objective

Create the Platform Activity Dashboard.

The dashboard provides a high-level operational overview of BUBU by summarizing platform activity into key operational indicators.

The dashboard consumes existing Platform Activity data.

It never generates events or executes business logic.

---

# Business Context

Platform Administrators need to quickly assess whether BUBU is operating normally.

Rather than reviewing individual events, they require a summarized operational view that highlights platform activity, workload and recent execution results.

The dashboard complements the Activity Feed and Activity Timeline.

---

# Scope

Implement:

* Activity summary cards
* Recent activity widget
* Activity by category
* Recent failures
* Quick navigation

Reuse:

* Platform Activity API
* Activity Timeline
* Activity Feed

Do not implement:

* Platform Health
* Performance metrics
* Alerting
* Notifications

---

# User Story

**As a**

Platform Administrator

**I want**

a dashboard summarizing platform activity

**So that**

I can quickly determine whether BUBU is operating normally.

---

# Dashboard Layout

```text
+--------------------------------------------------------------------+

                     Platform Activity Dashboard

---------------------------------------------------------------------

 Activities Today        Failed Activities

 Active Components       Last Scheduler Execution

---------------------------------------------------------------------

 Recent Activity

---------------------------------------------------------------------

 Activity by Category

---------------------------------------------------------------------

 Recent Failures

+--------------------------------------------------------------------+
```

---

# Dashboard Cards

## Activities Today

Display:

* Total activities generated today.

---

## Failed Activities

Display:

* Number of failed operations.

---

## Active Components

Display:

* Number of platform components generating events.

---

## Last Scheduler Execution

Display:

* Timestamp
* Status
* Duration

---

# Recent Activity

Display the latest platform events.

Each item shows:

* Timestamp
* Event
* Component
* Status

Selecting an item opens the Activity Details panel.

---

# Activity by Category

Display a summary grouped by:

* Monitoring
* Scheduler
* Customer Health
* Findings
* Work Queue
* Recovery
* System

For the MVP, this may be presented as a simple table.

Charts are optional.

---

# Recent Failures

Display:

* Timestamp
* Component
* Error Description

If no failures exist:

```text
No failures detected.
```

---

# Technical Tasks

Create:

```text
frontend/src/components/activity/

ActivitySummaryCards.jsx

RecentActivityWidget.jsx

ActivityCategorySummary.jsx

RecentFailuresWidget.jsx
```

Enhance:

```text
frontend/src/pages/BubuOperations/

PlatformActivity.jsx
```

---

# Integration

Consume:

```http
GET /api/admin/activity

GET /api/admin/activity/recent

GET /api/admin/activity/summary
```

Reuse the existing Activity API.

---

# Backend Impact

None.

All required APIs already exist.

---

# Frontend Impact

Create the Activity Dashboard using reusable components.

Do not duplicate Activity Feed or Timeline functionality.

---

# Acceptance Criteria

* Dashboard loads successfully.
* Summary cards display correctly.
* Recent Activity widget displays latest events.
* Activity by Category displays aggregated information.
* Recent Failures widget displays failed events.
* Existing functionality remains unchanged.

---

# Out of Scope

Do not implement:

* Platform Health
* Alert notifications
* Predictive analytics
* Performance optimization

---

# Deliverables

* Platform Activity Dashboard
* Summary Cards
* Recent Activity Widget
* Category Summary
* Recent Failures Widget

---

# Definition of Done

Platform Administrators can assess the operational state of BUBU from a single dashboard before drilling down into the Activity Feed or Timeline.

---

# Notes for AI Coding Assistants

The Activity Dashboard is a visualization layer.

Reuse existing Activity APIs and components.

Do not create new aggregation logic in the frontend.

All calculations must be performed by the backend services.
