# Health Score

## Purpose

This document defines the Health Score business concept.

The Health Score represents the current operational condition of a customer.

It provides a simplified business indicator derived from Customer Health.

The Health Score allows Customer Success teams to quickly understand customer condition without reviewing every operational signal.

---

# Definition

The Health Score is a business indicator that summarizes customer operational health into a single measurable value.

It does not replace Customer Health.

It represents the current overall condition of the customer.

The Health Score is always explainable through Findings, Health Events and Recommendations.

---

# Business Objectives

The Health Score exists to:

* Prioritize customer attention.
* Compare customers consistently.
* Detect deterioration trends.
* Measure customer recovery.
* Support business decisions.

---

# Score Characteristics

The Health Score is:

* Dynamic
* Explainable
* Comparable
* Historical
* Evidence-based

The score changes whenever Customer Health is evaluated.

---

# Health Status

The Health Score is translated into a business status.

Example:

| Score  | Status    | Business Meaning                |
| ------ | --------- | ------------------------------- |
| 90–100 | Healthy   | Customer operating normally     |
| 70–89  | Stable    | Minor observations              |
| 50–69  | Attention | Customer should be monitored    |
| 30–49  | At Risk   | Recovery actions required       |
| 0–29   | Critical  | Immediate intervention required |

Score ranges are configurable.

---

# Score Dimensions

The Health Score summarizes multiple operational dimensions.

Typical dimensions include:

* Consumption
* Billing
* Payments
* Support
* SLA Compliance
* Contracts
* Customer Experience
* Business Policies

Additional dimensions may be incorporated without changing the Health Score concept.

---

# Historical Evolution

The Health Score evolves over time.

Each Customer Health evaluation produces a new score.

Historical scores remain available for trend analysis.

The current score always represents the latest evaluation.

---

# Business Rules

### Rule 1

Every Customer Health Record has exactly one current Health Score.

---

### Rule 2

The Health Score is generated exclusively by the Customer Health Engine.

---

### Rule 3

The Health Score cannot exist without a Customer Health Record.

---

### Rule 4

Every Health Score must be explainable through Findings and Health Events.

---

### Rule 5

A Health Score never replaces detailed analysis.

It summarizes it.

---

### Rule 6

Historical Health Scores are preserved.

Previous values are never overwritten.

---

### Rule 7

The Health Score is independent of customer ownership.

Assigning a customer to a portfolio never changes the score.

---

# Relationships

The Health Score is derived from:

* Customer Health
* Health Events
* Findings
* Business Evidence

The Health Score influences:

* Recommendations
* Customer prioritization
* Monitoring priority
* Portfolio management

---

# Design Principles

The Health Score is a business indicator.

It is not a prediction.

It reflects the customer's current operational condition based on available evidence.

The calculation algorithm may evolve over time without changing the business meaning of the Health Score.
