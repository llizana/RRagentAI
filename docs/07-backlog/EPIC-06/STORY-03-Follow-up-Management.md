# STORY-03 — Follow-up Management

## Epic

EPIC-06 — Customer Recovery Workspace

---

# Objective

Implement Follow-up Management within the Customer Recovery Workspace.

Follow-ups help Customer Success organize and track pending recovery actions until the customer has been successfully recovered.

Follow-ups represent planned work.

They never modify Customer Health.

---

# Business Context

Recovery rarely consists of a single action.

Most customers require multiple interactions over several days or weeks.

Examples include:

* Follow-up meeting after an executive call.
* Verify billing issue resolution.
* Confirm SLA improvement.
* Review customer consumption after 30 days.
* Validate contract negotiation progress.

The platform must allow Customer Success to plan and track these follow-up actions.

---

# Scope

Implement:

* Follow-up creation
* Follow-up scheduling
* Follow-up status
* Follow-up notes
* Follow-up history

Reuse:

* Recovery Activities
* Customer Recovery Workspace

Do not implement:

* Notifications
* Calendar integration
* Automatic reminders
* Workflow automation

---

# User Story

**As a**

Customer Success Executive

**I want**

to schedule follow-up actions

**So that**

I can ensure every recovery plan is executed completely.

---

# Follow-up Model

Each Follow-up contains:

* Follow-up ID
* Customer ID
* Related Activity (optional)
* Title
* Description
* Due Date
* Assigned Executive
* Status
* Completion Date
* Notes

---

# Follow-up Status

Supported values:

* Planned
* Scheduled
* Completed
* Cancelled
* Overdue

Follow-up Status represents operational progress only.

It never modifies Customer Health.

---

# Follow-up Workflow

```text
Recovery Activity

↓

Follow-up Created

↓

Scheduled

↓

Completed

↓

Recovery Continues
```

---

# Technical Tasks

Create:

```text
backend/src/lib/recovery/

followUpService.js
```

Persist data in:

```text
backend/data/

follow-ups.json
```

Responsibilities:

* Create follow-up
* Update follow-up
* Complete follow-up
* Retrieve follow-ups
* Retrieve overdue follow-ups

---

# API Endpoints

Implement:

```http
GET    /api/recovery/:customerId/follow-ups

POST   /api/recovery/:customerId/follow-ups

PUT    /api/recovery/follow-ups/:followUpId

DELETE /api/recovery/follow-ups/:followUpId
```

---

# Frontend Impact

Enhance the Customer Recovery Workspace.

Add a new section:

**Follow-up Management**

Display:

* Upcoming Follow-ups
* Overdue Follow-ups
* Completed Follow-ups

Allow:

* Create Follow-up
* Edit Follow-up
* Complete Follow-up

---

# Backend Impact

Create:

```text
backend/src/lib/recovery/

followUpService.js
```

Create or extend:

```text
backend/src/routes/

recovery.js
```

Reuse existing persistence mechanisms.

---

# Acceptance Criteria

* Follow-ups can be created.
* Due dates are stored.
* Follow-ups can be completed.
* Overdue follow-ups are identified.
* History is preserved.
* Customer Health remains unchanged.

---

# Out of Scope

Do not implement:

* Email reminders
* Calendar synchronization
* Push notifications
* Workflow automation
* SLA monitoring

---

# Deliverables

* Follow-up Service
* Follow-up API
* Follow-up Management UI
* Follow-up History

---

# Definition of Done

Customer Success can schedule, manage and complete follow-up actions for every recovery plan.

The platform provides complete operational visibility into pending and completed follow-up activities.

---

# Notes for AI Coding Assistants

Follow-ups are operational planning artifacts.

They never change Customer Health.

They complement Recovery Activities by organizing future work required to recover the customer.

Reuse the existing Customer Recovery Workspace.

Avoid introducing calendar or notification frameworks in the MVP.
