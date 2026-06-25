# EPIC-02 — Monitoring Programs

## Objective

Introduce configurable Monitoring Programs that allow BUBU to autonomously define which customer populations should be continuously evaluated.

Monitoring Programs are the entry point for autonomous Customer Health generation.

They define **who** is monitored.

They never define **how** Customer Health is calculated.

---

# Business Value

Organizations may have thousands or millions of customers.

Evaluating every customer continuously is neither necessary nor efficient.

Monitoring Programs allow administrators to prioritize customer populations based on business criteria.

Examples include:

* Strategic Accounts
* Commercial Customers
* High Revenue Customers
* Customers with contract renewal within 180 days
* Customers with unpaid invoices
* Customers with active billing disputes
* Customers showing consumption deterioration

---

# Scope

This Epic includes:

* Monitoring Program domain model
* CRUD operations
* Validation
* Persistence
* Administrative APIs
* User Interface

This Epic does **not** execute Customer Health evaluations.

Execution belongs to the Scheduler (EPIC-03).

---

# User Story

**As a**

Platform Administrator

**I want**

to configure Monitoring Programs

**So that**

BUBU knows which customer populations must be evaluated automatically.

---

# Functional Requirements

Each Monitoring Program shall define:

* Name
* Description
* Status (Active / Inactive)
* Evaluation Frequency
* Customer Selection Criteria
* Priority
* Creation Date
* Last Modified Date

Customer selection criteria may include:

* Customer Segment
* Annual Revenue
* Contract Renewal Window
* Health Score Threshold
* Consumption Trend
* Billing Status
* Payment Status
* Open Support Tickets
* Custom Rules

---

# Backend Changes

Create:

```text
backend/src/lib/monitoring/

monitoringProgramService.js
```

Responsibilities:

* Create Program
* Update Program
* Delete Program
* Enable Program
* Disable Program
* Validate Program

---

# Persistence

Create a new persistence model for Monitoring Programs.

The initial MVP may use JSON storage.

Future versions may migrate to a relational database without changing the service interface.

---

# API

Expose new administrative endpoints.

```http
GET    /api/admin/programs

GET    /api/admin/programs/{id}

POST   /api/admin/programs

PUT    /api/admin/programs/{id}

DELETE /api/admin/programs/{id}

POST   /api/admin/programs/{id}/enable

POST   /api/admin/programs/{id}/disable
```

---

# Frontend

Create a Monitoring Programs page within the BUBU Operations Center.

Capabilities include:

* List Monitoring Programs
* Create Program
* Edit Program
* Enable / Disable Program
* Delete Program
* View Program Details

The UI should support future expansion with advanced filtering.

---

# Acceptance Criteria

* Administrators can create Monitoring Programs.
* Programs can be edited and deleted.
* Programs can be activated or deactivated.
* Validation prevents invalid configurations.
* Programs are persisted successfully.
* Existing Customer Success functionality remains unchanged.

---

# Out of Scope

This Epic does not include:

* Scheduler execution
* Customer Health generation
* Watchlist updates
* Platform metrics

These capabilities will be implemented in subsequent Epics.

---

# Dependencies

Depends on:

* EPIC-01 — BUBU Operations Center Foundation

---

# Definition of Done

The Epic is complete when:

* Monitoring Programs can be fully managed.
* Administrative APIs are operational.
* The BUBU Operations Center displays Monitoring Programs.
* Program data is persisted.
* No Customer Health evaluations are triggered yet.

---

# Notes for AI Coding Assistants

Implement Monitoring Programs as configuration objects only.

Do not introduce evaluation logic.

The Scheduler will consume these configurations in the next Epic.

Maintain a clear separation between **configuration** and **execution**.
