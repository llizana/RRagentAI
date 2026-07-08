# EPIC-05 — Watchlist

## Objective

Create the Watchlist service that continuously prioritizes customers requiring Customer Success attention.

The Watchlist consumes Customer Health Intelligence and transforms it into an operational work queue.

It never performs Customer Health analysis.

---

# Business Value

Large organizations may have thousands or millions of customers.

Customer Success teams cannot review every customer every day.

The Watchlist continuously identifies the customers that require immediate attention and presents them in business priority order.

The Watchlist is the operational bridge between autonomous intelligence and human intervention.

---

# Scope

This Epic includes:

* Watchlist generation
* Customer prioritization
* Priority calculation
* Queue management
* Assignment readiness
* Administrative dashboard
* Customer Success dashboard integration

This Epic does not include customer recovery activities.

Recovery belongs to Customer Success.

---

# User Story

**As a**

Customer Success Executive

**I want**

to see a prioritized list of customers requiring attention

**So that**

I can focus my time on the customers with the highest business impact.

---

# Watchlist Principles

The Watchlist is generated automatically.

No user manually adds customers.

Every customer appears because Customer Health Intelligence determined that attention is required.

---

# Priority Model

Priority is calculated using Customer Health Intelligence.

Typical inputs include:

* Health Score
* Health Trend
* Contract Renewal Window
* Revenue
* Business Criticality
* Recommendation Severity
* Billing Risk
* Consumption Deterioration
* Support Issues

The prioritization algorithm may evolve over time.

The Customer Health Engine remains the source of all analytical information.

---

# Watchlist Entry

Every Watchlist entry includes:

* Customer
* Current Health Score
* Health Trend
* Priority
* Primary Risk
* Recommendation Summary
* Last Evaluation
* Assigned Executive (optional)
* Monitoring Program
* Current Status

---

# Customer Status

Suggested operational states:

* New
* Pending Assignment
* Assigned
* In Progress
* Monitoring
* Recovered
* Closed

These states describe operational work.

They do not modify Customer Health.

---

# Watchlist Lifecycle

```text
Customer Health Intelligence
            │
            ▼
Priority Calculation
            │
            ▼
Watchlist Entry
            │
            ▼
Assignment
            │
            ▼
Customer Success
            │
            ▼
Customer Re-evaluation
            │
            ▼
Watchlist Updated
```

Every Customer Health evaluation may update the Watchlist.

---

# Backend Changes

Create:

```text
backend/src/lib/watchlist/

watchlistService.js

priorityService.js
```

Responsibilities:

## watchlistService.js

* Generate Watchlist
* Update entries
* Remove recovered customers
* Manage lifecycle

## priorityService.js

* Calculate priority
* Rank customers
* Resolve ties
* Apply business weighting

Neither service performs Customer Health analysis.

---

# Administrative APIs

Create:

```http
GET /api/admin/watchlist

GET /api/admin/watchlist/{customerId}

POST /api/admin/watchlist/refresh
```

Customer Success APIs:

```http
GET /api/customers/watchlist

POST /api/customers/{id}/assign
```

The Watchlist is shared.

Different workspaces consume different views.

---

# Frontend Changes

## BUBU Operations Center

New dashboard widget:

* Watchlist Summary

New page:

* Watchlist Management

Capabilities:

* View priorities
* View monitoring source
* Filter by Monitoring Program
* Search customers

---

## Customer Success Workspace

Enhance the existing portfolio view.

Allow:

* Assign customer
* View priority
* View primary risk
* Open Customer Health Record
* Open Customer Timeline
* Open Chat

Customer Success consumes the Watchlist.

---

# Assignment

A customer may be assigned to one Customer Success Executive.

Assignment changes ownership.

Assignment never changes Customer Health.

---

# Acceptance Criteria

* Watchlist is generated automatically.
* Customers are prioritized.
* Recovered customers disappear automatically.
* Newly deteriorated customers appear automatically.
* Customer Success can assign customers.
* Existing Customer Health Engine remains unchanged.

---

# Out of Scope

This Epic does not include:

* Notifications
* Email alerts
* Predictive AI
* Escalation workflows

These belong to future Epics.

---

# Dependencies

Requires:

* EPIC-01
* EPIC-02
* EPIC-03
* EPIC-04

---

# Definition of Done

The Epic is complete when:

* The Watchlist is generated automatically.
* Customer priority is calculated.
* Customer Success receives a prioritized work queue.
* Assignment works correctly.
* Watchlist updates automatically after Customer Health evaluations.
* No Customer Health logic has been duplicated.

---

# Notes for AI Coding Assistants

The Watchlist is an operational projection of Customer Health Intelligence.

It does not evaluate customers.

It does not generate recommendations.

It consumes existing Customer Health Intelligence and transforms it into a prioritized work queue for Customer Success.

The Watchlist should always reflect the latest Customer Health evaluation.
