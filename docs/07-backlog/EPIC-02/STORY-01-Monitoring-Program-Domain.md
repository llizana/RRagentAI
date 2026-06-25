# STORY-01 — Monitoring Program Domain Model

## Epic

EPIC-02 — Monitoring Programs

---

# Objective

Introduce the business entity **Monitoring Program**.

This story defines the domain model used by BUBU to determine which customer populations should be monitored.

No execution logic is implemented.

No scheduler is implemented.

No Customer Health evaluation is performed.

---

# Business Context

Organizations may monitor different customer populations.

Examples include:

* Strategic Customers
* Enterprise Customers
* Customers renewing within 90 days
* Customers with unpaid invoices
* Customers with billing disputes
* High Revenue Customers

Monitoring Programs define WHO should be monitored.

They never define HOW customer health is calculated.

---

# Scope

Implement:

* Monitoring Program model
* Domain validation
* Program status
* Selection criteria
* Program metadata

Do not implement:

* Persistence
* REST API
* Scheduler
* Customer Health Engine
* User Interface

---

# User Story

**As a**

Platform Administrator

**I want**

to define Monitoring Programs

**So that**

BUBU knows which customer populations should be evaluated.

---

# Monitoring Program

A Monitoring Program contains:

* Identifier
* Name
* Description
* Status
* Priority
* Evaluation Frequency
* Selection Criteria
* Created Date
* Updated Date

---

# Selection Criteria

The model shall support criteria such as:

* Customer Segment
* Customer Type
* Annual Revenue
* Contract Renewal Window
* Billing Status
* Payment Status
* Consumption Trend
* Support Risk

Additional criteria may be added in future releases.

---

# Program Status

Supported values:

* Draft
* Active
* Inactive
* Archived

Only Active programs may be executed by the Scheduler.

---

# Validation Rules

A Monitoring Program must have:

* Name
* Evaluation Frequency
* At least one Selection Criterion

Program names should be unique.

---

# Technical Tasks

Create:

```text
backend/src/lib/monitoring/

MonitoringProgram.js
```

The model should encapsulate validation rules.

Business validation belongs to the domain model.

---

# Backend Impact

Create only the domain model.

No persistence.

No routes.

No APIs.

---

# Acceptance Criteria

* Monitoring Program model exists.
* Validation rules are implemented.
* Program status is supported.
* Selection criteria are represented.
* Scheduler integration is not implemented.

---

# Out of Scope

* JSON persistence
* CRUD
* REST API
* UI
* Scheduler

---

# Deliverables

* Monitoring Program domain model
* Validation rules
* Unit tests

---

# Definition of Done

The story is complete when the application contains a reusable Monitoring Program business model ready to be persisted and consumed by future stories.

---

# Notes for AI Coding Assistants

This story defines the business entity only.

Avoid introducing persistence, APIs or execution logic.

Future stories will extend this model without modifying its business responsibilities.
