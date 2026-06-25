# Retention Case

## Purpose

This document defines the Retention Case domain model.

A Retention Case represents the operational work performed by Customer Success to recover customer health and maximize contract renewal.

While Customer Health describes the customer's condition, the Retention Case describes the organization's response.

---

# Definition

A Retention Case is a business object created when Customer Health indicates that customer intervention is required.

The case becomes the operational workspace where Customer Success plans, executes and tracks recovery activities.

A Retention Case does not calculate Customer Health.

It manages business intervention.

---

# Business Objective

Retention Cases allow organizations to:

* Organize customer recovery activities.
* Assign ownership.
* Track progress.
* Measure intervention effectiveness.
* Improve contract renewal outcomes.

---

# Creation

A Retention Case may be created when:

* Customer Health reaches a configurable risk threshold.
* A critical recommendation requires follow-up.
* Customer Success manually decides to manage a customer through a structured recovery process.

The creation rules are configurable.

---

# Case Structure

Every Retention Case contains:

## Case Information

* Case ID
* Customer
* Created Date
* Current Status
* Priority
* Assigned Executive

---

## Customer Context

Reference to:

* Customer Health Record
* Current Health Score
* Health Timeline
* Recommendations

The case references Customer Health.

It never duplicates it.

---

## Recovery Plan

Business actions defined by Customer Success.

Examples:

* Executive meeting
* Contract review
* Billing dispute resolution
* Technical inspection
* Customer visit

---

## Activities

Chronological record of all recovery actions.

Examples:

* Recommendation accepted.
* Customer contacted.
* Meeting completed.
* Contract renegotiated.
* Billing issue resolved.

---

## Outcome

Final business result.

Examples:

* Customer recovered.
* Renewal signed.
* Customer lost.
* Case cancelled.

---

# Lifecycle

```text
Customer Health Evaluation
        │
        ▼
Risk Detected
        │
        ▼
Retention Case Created
        │
        ▼
Assigned to Executive
        │
        ▼
Recovery Activities
        │
        ▼
Customer Health Re-evaluated
        │
        ▼
Case Closed
```

---

# Case Status

Typical lifecycle states include:

* New
* Assigned
* In Progress
* Waiting
* Monitoring
* Completed
* Closed
* Cancelled

Organizations may extend these states.

---

# Ownership

BUBU owns Customer Health.

Customer Success owns the Retention Case.

Ownership never overlaps.

---

# Business Rules

### Rule 1

A Retention Case references exactly one Customer.

---

### Rule 2

A customer may have multiple Retention Cases during its lifecycle.

Only one active Retention Case should normally exist at a time.

---

### Rule 3

Retention Cases never modify Customer Health.

Customer Health changes only after a new evaluation by the Customer Health Engine.

---

### Rule 4

Closing a Retention Case does not close Customer Health.

Customer Health continues to evolve.

---

### Rule 5

Every Retention Case references an existing Customer Health Record.

---

### Rule 6

Recommendations may become Activities within a Retention Case.

---

### Rule 7

Customer Success Executives own case execution.

BUBU provides intelligence and recommendations.

---

# Relationships

A Retention Case references:

* Customer
* Customer Health Record
* Health Score
* Recommendations
* Assigned Executive

A Retention Case generates:

* Recovery Activities
* Follow-up History
* Business Outcomes

---

# Design Principles

Customer Health represents customer reality.

Retention Cases represent organizational response.

The two concepts must remain independent.

Customer Health answers:

> "What is happening to the customer?"

Retention Cases answer:

> "What are we doing about it?"
