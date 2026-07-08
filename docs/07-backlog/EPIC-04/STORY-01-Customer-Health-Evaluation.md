# STORY-01 — Customer Health Evaluation

## Epic

EPIC-04 — Customer Health Intelligence

---

# Objective

Implement the Customer Health Evaluation process.

This story establishes the mechanism that transforms customer business signals into a Customer Health Record.

The evaluation process is the analytical core of the Renewal & Retention Agent.

---

# Business Context

Customer information originates from multiple business domains.

Examples include:

* Consumption
* Billing
* Payments
* Support
* Contract Renewal

The Customer Health Evaluation process consolidates these signals into a single Customer Health assessment.

---

# Scope

Implement:

* Customer Health evaluation workflow.
* Business signal aggregation.
* Health Score calculation.
* Domain Health calculation.
* Customer Health Record update.

Reuse the existing analytical engine.

Do not implement:

* Change Detection
* Timeline
* Findings
* Recommendations
* Watchlist

---

# User Story

**As a**

BUBU

**I want**

to evaluate customer health

**So that**

I can determine the customer's current operational condition.

---

# Evaluation Inputs

Customer Health Evaluation shall consume:

* Customer Profile
* Consumption History
* Billing History
* Payment History
* Support History
* Contract Information
* Business Policies

Future versions may introduce additional business domains.

---

# Evaluation Outputs

Each evaluation produces:

* Customer Health Score
* Overall Health Status
* Domain Health
* Evaluation Timestamp

The result becomes the latest Customer Health Record.

---

# Evaluation Flow

```text
Business Signals

↓

Customer Health Engine

↓

Health Score

↓

Customer Health Record
```

---

# Technical Tasks

Reuse:

```text
backend/src/lib/

analysis.js
```

Extend the existing implementation where necessary.

Do not replace it.

---

# Backend Impact

Update the Customer Health Engine to produce a complete Customer Health Record.

No new APIs are required.

---

# Acceptance Criteria

* Customer Health is evaluated successfully.
* Health Score is calculated.
* Domain Health is updated.
* Customer Health Record is persisted.
* Existing APIs continue working.

---

# Out of Scope

Do not implement:

* Timeline
* Recommendations
* Watchlist
* Scheduler

---

# Deliverables

* Customer Health Evaluation
* Updated Customer Health Record
* Health Score calculation

---

# Definition of Done

The platform can consistently evaluate the operational health of a customer and produce an updated Customer Health Record.

---

# Notes for AI Coding Assistants

This story extends the existing Customer Health Engine.

Do not create a second evaluation engine.

The Customer Health Engine remains the single source of truth for customer health evaluation.
