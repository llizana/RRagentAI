# EPIC-06 — Customer Health Lifecycle

## Objective

Introduce the Customer Health Lifecycle to manage the operational journey of customers from risk detection to recovery.

This Epic defines how Customer Success interacts with Customer Health Intelligence over time.

Customer Health represents the customer's condition.

The Customer Health Lifecycle represents the organization's response.

---

# Business Value

Generating Customer Health Intelligence is only the beginning.

Organizations create value when they successfully recover customer relationships and improve renewal outcomes.

This Epic provides visibility into the complete customer recovery lifecycle.

It allows the organization to understand:

* Which customers are improving.
* Which customers remain at risk.
* Which recovery plans are effective.
* Which customers require escalation.

---

# Scope

This Epic includes:

* Customer Lifecycle states.
* Customer assignment.
* Recovery tracking.
* Follow-up activities.
* Recovery milestones.
* Customer re-evaluation.
* Recovery outcome.

This Epic does not implement notifications or workflow automation.

---

# User Story

**As a**

Customer Success Executive

**I want**

to manage customer recovery from assignment until resolution

**So that**

I can improve Customer Health and maximize contract renewal.

---

# Customer Lifecycle

Every customer follows a lifecycle.

```text
Customer Health Intelligence
            │
            ▼
Watchlist
            │
            ▼
Pending Assignment
            │
            ▼
Assigned
            │
            ▼
Recovery Plan
            │
            ▼
Follow-up
            │
            ▼
Customer Re-evaluation
            │
      ┌─────┴─────┐
      ▼           ▼
Recovered    Still At Risk
      │           │
      ▼           ▼
Closed     Continue Recovery
```

The lifecycle is continuous.

Customers may move between states multiple times.

---

# Lifecycle States

The MVP supports the following operational states.

* New
* Pending Assignment
* Assigned
* Under Investigation
* Recovery In Progress
* Monitoring
* Recovered
* Escalated
* Closed

Lifecycle state is independent from Customer Health.

A customer may be:

* Critical + Assigned
* Warning + Monitoring
* Healthy + Closed

---

# Assignment

Customer Success may assign ownership.

Assignment includes:

* Executive
* Assignment Date
* Expected Review Date
* Current Status

Assignment never changes Customer Health.

---

# Recovery Activities

Executives may register activities.

Examples:

* Customer meeting
* Contract review
* Billing clarification
* Technical investigation
* Commercial proposal
* Executive escalation

Activities become part of the Recovery History.

---

# Recovery Timeline

Every Recovery Activity is appended to the customer timeline.

Examples:

* Assigned
* Customer contacted
* Executive meeting completed
* Recommendation accepted
* Health improved
* Customer recovered

The Recovery Timeline complements the Customer Health Timeline.

---

# Re-evaluation

Recovery progress is validated only through a new Customer Health evaluation.

The platform never marks a customer as recovered manually.

Recovery is confirmed by the Customer Health Engine.

---

# Backend Changes

Create:

```text
backend/src/lib/lifecycle/

lifecycleService.js

assignmentService.js

activityService.js
```

Responsibilities:

## lifecycleService.js

* Manage lifecycle state.
* Validate state transitions.
* Update recovery progress.

---

## assignmentService.js

* Assign customer.
* Reassign customer.
* Remove assignment.
* Maintain ownership history.

---

## activityService.js

* Register activities.
* Maintain activity history.
* Attach notes.
* Link activities to recommendations.

---

# Administrative APIs

```http
GET /api/customers/{id}/lifecycle

GET /api/customers/{id}/activities

POST /api/customers/{id}/assign

POST /api/customers/{id}/activities

PUT /api/customers/{id}/lifecycle
```

---

# Frontend Changes

Enhance the Customer Success Workspace.

New sections include:

* Lifecycle Status
* Assigned Executive
* Recovery Progress
* Recovery Timeline
* Follow-up Activities

The Customer Health page becomes the central operational workspace.

---

# Business Rules

Rule 1

Only one active owner may exist per customer.

---

Rule 2

Recovery Activities never modify Customer Health directly.

---

Rule 3

Customer Health evaluations determine whether recovery has been successful.

---

Rule 4

Customers automatically leave the Watchlist when they no longer require attention.

---

Rule 5

Recovered customers remain part of the historical record.

---

# Acceptance Criteria

* Customers move through lifecycle states.
* Assignment is supported.
* Recovery activities are recorded.
* Recovery history is preserved.
* Customer Health determines recovery outcome.
* Customer Success can manage recovery without affecting Customer Health calculations.

---

# Out of Scope

This Epic does not include:

* Notifications
* Email integration
* SLA management
* Workflow automation
* Escalation rules

These capabilities belong to future releases.

---

# Dependencies

Requires:

* EPIC-01
* EPIC-02
* EPIC-03
* EPIC-04
* EPIC-05

---

# Definition of Done

The Epic is complete when:

* Customer lifecycle states are operational.
* Assignment works correctly.
* Recovery activities are persisted.
* Recovery timeline is available.
* Customer Health re-evaluation determines recovery success.
* Existing Customer Health Engine remains unchanged.

---

# Notes for AI Coding Assistants

Do not confuse Customer Health with Customer Lifecycle.

Customer Health describes the customer.

Customer Lifecycle describes the organization's response.

Both concepts evolve independently but complement each other.

The Customer Health Engine remains the source of truth for customer condition.

The Lifecycle services manage operational execution only.
