# Customer Health Record

## Purpose

This document defines the Customer Health Record.

The Customer Health Record is the central business entity of the Renewal & Retention Agent.

It represents the complete clinical history of a customer's operational health.

Every Customer Health evaluation updates the Customer Health Record.

The record becomes the single source of truth regarding customer health.

---

# Definition

A Customer Health Record is a continuously evolving business document that describes the operational condition of a customer.

Unlike a traditional report, a Customer Health Record is never recreated.

It grows throughout the customer's lifecycle by recording evaluations, events, findings and recommendations.

---

# Business Objective

The Customer Health Record enables the organization to:

* Understand the current customer situation.
* Understand how customer health has evolved.
* Explain why customer health changed.
* Support Customer Success decisions.
* Preserve historical business knowledge.

---

# Record Structure

A Customer Health Record contains the following business sections.

## Customer Information

Basic customer identification.

Examples:

* Customer ID
* Customer Name
* Segment
* Industry
* Strategic Level

---

## Health Summary

Current operational status.

Includes:

* Current Health Score
* Current Health Status
* Overall Risk Level
* Last Evaluation Date

This section always reflects the latest evaluation.

---

## Health Timeline

Chronological history of Customer Health.

Each evaluation creates a new timeline entry.

The timeline never removes historical information.

---

## Health Events

Collection of significant business events detected during evaluations.

Examples:

* Consumption reduction
* Invoice overdue
* Billing dispute
* SLA breach
* Customer recovery
* Contract renewal approaching

Health Events explain changes in customer health.

---

## Findings

Business observations generated during evaluation.

Examples:

* Monthly consumption decreased 30%.
* Two invoices remain unpaid.
* Three critical support incidents remain open.

Findings describe facts supported by evidence.

---

## Recommendations

Business actions proposed by BUBU.

Recommendations are always linked to Findings.

Examples:

* Schedule executive review.
* Resolve billing dispute.
* Contact customer.
* Review contract obligations.

---

## Evidence

Supporting business information used during analysis.

Examples:

* Billing records
* Support history
* Consumption trends
* Contract clauses
* Policy violations

Evidence supports explainability.

---

# Lifecycle

The Customer Health Record evolves continuously.

```text
Customer Created
        │
        ▼
Initial Health Evaluation
        │
        ▼
Customer Health Record Created
        │
        ▼
Continuous Evaluations
        │
        ▼
Timeline Updated
        │
        ▼
Recommendations Updated
        │
        ▼
Continuous Monitoring
```

The Customer Health Record never expires.

---

# Update Rules

Each Customer Health evaluation updates the record.

The following information may change:

* Health Score
* Health Status
* Findings
* Recommendations
* Health Timeline
* Health Events

Historical information is never deleted.

---

# Business Rules

### Rule 1

Each customer owns one Customer Health Record.

---

### Rule 2

Customer Health Records are continuously updated.

They are never recreated.

---

### Rule 3

Every evaluation creates a new historical entry.

---

### Rule 4

Every Recommendation must reference one or more Findings.

---

### Rule 5

Every Finding must be supported by business evidence.

---

### Rule 6

The latest evaluation represents the current operational state.

Historical evaluations remain available for comparison.

---

### Rule 7

Customer Health Records are immutable from a historical perspective.

Past evaluations cannot be modified.

---

# Ownership

The Customer Health Record is maintained exclusively by the Customer Health Engine.

Customer Success users may consult the record but cannot alter analytical information.

---

# Relationships

The Customer Health Record references:

* Customer
* Customer Profile
* Health Timeline
* Health Events
* Findings
* Recommendations
* Contracts
* Policies
* Business Evidence

It serves as the central aggregation point for customer intelligence.

---

# Design Principles

The Customer Health Record should be treated as a business asset rather than a technical object.

Its purpose is to preserve organizational knowledge about customer health throughout the entire customer lifecycle.

Every analytical capability developed within the platform ultimately contributes to enriching the Customer Health Record.
