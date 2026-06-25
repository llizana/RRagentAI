# STORY-04 — Scheduler Console

## Epic

EPIC-03 — Monitoring Scheduler

---

# Objective

Create the Scheduler Console within the BUBU Operations Center.

The Scheduler Console provides administrators with a centralized interface to supervise and control the Monitoring Scheduler.

This console consumes the Scheduler APIs implemented in previous stories.

No scheduling logic is implemented in this story.

---

# Business Context

The Scheduler is responsible for executing Monitoring Programs in the background.

Administrators require operational visibility and control over the Scheduler without interacting directly with backend services.

The Scheduler Console becomes the operational control panel for background execution.

---

# Scope

Implement:

* Scheduler status panel.
* Manual controls.
* Recent execution list.
* Monitoring Program execution.
* Execution details panel.

Do not implement:

* Scheduler logic.
* Customer Health analysis.
* Monitoring Program administration.
* Platform Activity dashboard.
* Platform Health.

---

# User Story

**As a**

Platform Administrator

**I want**

to supervise and control the Scheduler through the BUBU Operations Center

**So that**

I can ensure Monitoring Programs execute correctly.

---

# Console Layout

The Scheduler Console contains the following sections.

```text
+--------------------------------------------------------------------+

                    Scheduler Console

---------------------------------------------------------------------

 Scheduler Status

---------------------------------------------------------------------

 Controls

---------------------------------------------------------------------

 Active Monitoring Programs

---------------------------------------------------------------------

 Recent Executions

---------------------------------------------------------------------

 Execution Details

+--------------------------------------------------------------------+
```

---

# Scheduler Status

Display:

* Running / Stopped
* Running Since
* Next Scheduled Execution
* Number of Active Programs
* Last Successful Execution

---

# Controls

Provide:

* Start Scheduler
* Stop Scheduler
* Refresh Status

Buttons must consume the Scheduler API.

---

# Active Monitoring Programs

Display:

* Program Name
* Status
* Frequency
* Last Execution
* Run Now button

Selecting **Run Now** triggers:

```http
POST /api/admin/programs/{id}/run
```

---

# Recent Executions

Display the latest Scheduler executions.

Columns:

* Execution Time
* Monitoring Program
* Duration
* Customers Evaluated
* Status

Selecting a row opens the Execution Details panel.

---

# Execution Details

Display:

* Execution ID
* Program
* Trigger Source
* Start Time
* End Time
* Duration
* Status
* Error Message (if applicable)

Read-only.

---

# Technical Tasks

Create:

```text
frontend/src/pages/BubuOperations/

SchedulerConsole.jsx
```

Create reusable components:

```text
frontend/src/components/scheduler/

SchedulerStatusCard.jsx

SchedulerControls.jsx

ProgramExecutionTable.jsx

ExecutionHistoryTable.jsx

ExecutionDetailsPanel.jsx
```

---

# Integration

Consume:

```http
GET  /api/admin/scheduler

GET  /api/admin/executions

GET  /api/admin/executions/{id}

POST /api/admin/scheduler/start

POST /api/admin/scheduler/stop

POST /api/admin/programs/{id}/run
```

Do not duplicate Scheduler logic in React.

---

# UI Guidelines

The Scheduler Console should communicate:

* Operational status.
* Transparency.
* Control.

Avoid:

* Charts.
* Animations.
* Decorative graphics.

Use tables, cards and status badges.

---

# Backend Impact

None.

Reuse the Scheduler API created in STORY-03.

---

# Acceptance Criteria

* Scheduler status is displayed.
* Administrators can start the Scheduler.
* Administrators can stop the Scheduler.
* Monitoring Programs can be executed manually.
* Recent executions are displayed.
* Execution details are available.
* Existing Customer Success functionality remains unchanged.

---

# Out of Scope

Do not implement:

* Platform Activity
* Platform Health
* Notifications
* Retry configuration
* Scheduler settings

---

# Deliverables

* Scheduler Console page
* Scheduler status panel
* Scheduler controls
* Execution history table
* Execution details panel

---

# Definition of Done

The Scheduler can be fully supervised and controlled through the BUBU Operations Center without requiring backend access.

---

# Notes for AI Coding Assistants

The Scheduler Console is an operational interface.

It consumes Scheduler APIs.

It never executes scheduling logic directly.

All business behavior must remain in the backend.

The frontend is responsible only for presenting information and invoking administrative actions.
