# Customer Health

## Purpose

This document defines the Customer Health domain model.

Customer Health is the central business capability of the Renewal & Retention Agent.

Every analytical process performed by BUBU exists to build, maintain or improve Customer Health.

---

# Definition

Customer Health represents the overall operational condition of a customer at a specific point in time.

It is a business representation rather than a technical metric.

Customer Health combines operational signals from multiple business domains into a single explainable assessment.

It answers one business question:

> **How healthy is this customer today, and why?**

---

# Business Objectives

Customer Health enables the organization to:

* Detect customer deterioration early.
* Understand why customer health changed.
* Prioritize customer intervention.
* Support contract renewal.
* Measure customer recovery over time.

---

# Customer Health Components

Customer Health is composed of multiple analytical dimensions.

## Customer Profile

Business context describing the customer.

Examples:

* Segment
* Industry
* Revenue
* Strategic importance
* Contract information

---

## Operational Signals

Evidence collected from business systems.

Examples include:

* Consumption
* Billing
* Payments
* Support
* SLA compliance
* Contracts
* Customer experience
* Business policies

Operational Signals are observations.

They are not conclusions.

---

## Health Events

Health Events describe meaningful changes detected during evaluation.

Examples:

* Consumption decreased
* Invoice overdue
* Billing dispute opened
* SLA breached
* Renewal approaching
* Customer recovered

Health Events explain customer evolution.

---

## Health Score

A numerical indicator representing overall customer health.

The Health Score summarizes the impact of all Health Events.

The calculation method is defined by the Customer Health Engine.

---

## Findings

Business observations generated during evaluation.

Examples:

* Consumption decreased 28%.
* Three invoices are overdue.
* Two critical incidents remain unresolved.

Findings describe evidence.

They never recommend actions.

---

## Recommendations

Business actions generated from Customer Health.

Examples:

* Schedule executive meeting.
* Resolve billing dispute.
* Escalate SLA issue.
* Perform contract review.

Recommendations always reference supporting Findings.

---

# Customer Health Lifecycle

Customer Health is continuously maintained.

It evolves throughout the customer lifecycle.

```text
Customer Created
        │
        ▼
Initial Evaluation
        │
        ▼
Customer Health Record
        │
        ▼
Continuous Monitoring
        │
        ▼
Health Events
        │
        ▼
Health Score Updated
        │
        ▼
Recommendations Updated
        │
        ▼
Customer Recovery
        │
        ▼
Continuous Monitoring
```

Customer Health never becomes static.

---

# Sources of Customer Health

Customer Health may originate from two business scenarios.

## Autonomous Monitoring

BUBU continuously evaluates customer populations.

This is the default platform behavior.

---

## Manual Evaluation

A Customer Success Executive requests Customer Health for a specific customer.

Both scenarios execute the same analytical process.

---

# Business Rules

### Rule 1

Every customer has at most one active Customer Health Record.

---

### Rule 2

Customer Health evolves over time.

It is never recreated from scratch.

---

### Rule 3

Every evaluation appends new Health Events.

Previous events are preserved.

---

### Rule 4

Customer Health must always be explainable.

Every conclusion must be supported by Findings.

---

### Rule 5

Recommendations are consequences of Customer Health.

Recommendations never define Customer Health.

---

### Rule 6

Customer Health belongs to the business domain.

It is independent from any user interface.

---

### Rule 7

Customer Health may exist even when no customer has been assigned to a portfolio.

Portfolio ownership never changes Customer Health.

---

# Relationships

Customer Health references:

* Customer
* Customer Profile
* Customer Health Record
* Health Timeline
* Health Event
* Health Score
* Findings
* Recommendations
* Contracts
* Policies

Customer Health does not own these entities.

It aggregates them into a business view.

---

# Ownership

Customer Health is owned exclusively by the Customer Health Engine.

No other component is allowed to calculate, modify or rebuild Customer Health.

Customer Success users consume Customer Health.

They never generate it.

---

# Design Principles

Customer Health is the single source of truth regarding the operational condition of a customer.

Every analytical capability implemented in the platform must contribute to improving the quality, explainability or usefulness of Customer Health.
