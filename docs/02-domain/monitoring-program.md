# Monitoring Program

## Purpose

This document defines the Monitoring Program domain model.

A Monitoring Program specifies which customer populations BUBU continuously evaluates.

Monitoring Programs are the mechanism that enables autonomous customer monitoring at scale.

---

# Definition

A Monitoring Program is a business definition that describes a customer population and the conditions under which that population should be continuously monitored.

A Monitoring Program does not analyze customers.

It defines **who** should be analyzed.

The Customer Health Engine defines **how** they are analyzed.

---

# Business Objective

Monitoring Programs allow organizations to:

* Monitor thousands or millions of customers automatically.
* Prioritize business resources.
* Focus Customer Success efforts.
* Continuously evaluate strategic customer populations.
* Adapt monitoring strategies without changing software.

---

# Program Structure

Every Monitoring Program contains the following elements.

## Program Information

Basic information describing the monitoring strategy.

Examples:

* Program Name
* Description
* Business Owner
* Status
* Priority

---

## Target Population

Defines which customers belong to the program.

Examples:

* Enterprise Customers
* Commercial Customers
* Strategic Accounts
* Government Customers

---

## Selection Criteria

Business rules that determine customer inclusion.

Examples:

* Annual Revenue > $100K
* Renewal within 90 days
* Open billing dispute
* Consumption decrease > 20%
* Tier 1 customers
* Active contracts only

Multiple criteria may be combined.

---

## Evaluation Frequency

Defines how often BUBU evaluates the selected population.

Examples:

* Hourly
* Daily
* Weekly
* Monthly
* On Demand

The execution frequency depends on business requirements.

---

## Business Domains

Defines which operational domains participate in Customer Health evaluation.

Examples:

* Consumption
* Billing
* Payments
* Support
* Contracts
* SLA Compliance
* Customer Experience

Programs may evaluate one or many domains.

---

## Business Policies

Policies define how Customer Health should be interpreted.

Examples:

* Critical customers require daily evaluation.
* Strategic accounts always receive executive recommendations.
* High-value contracts use stricter deterioration thresholds.

Policies influence analysis.

They do not select customers.

---

# Monitoring Lifecycle

```text
Monitoring Program Created
          │
          ▼
Customer Population Selected
          │
          ▼
Periodic Execution
          │
          ▼
Customer Health Evaluation
          │
          ▼
Customer Health Updated
          │
          ▼
Recommendations Updated
          │
          ▼
Next Scheduled Execution
```

Monitoring never ends while the program remains active.

---

# Business Examples

## Enterprise Monitoring

Population

Enterprise Customers

Frequency

Daily

Domains

* Consumption
* Billing
* Support
* Contracts

---

## Renewal Monitoring

Population

Customers renewing within 90 days.

Frequency

Daily

Domains

* Contracts
* Billing
* Customer Experience

---

## Revenue Protection

Population

Customers with Annual Revenue greater than $100,000.

Frequency

Weekly

Domains

* Consumption
* Billing
* Payments

---

## Critical Accounts

Population

Strategic customers identified by the business.

Frequency

Hourly

Domains

All operational domains.

---

# Business Rules

### Rule 1

A Monitoring Program defines customer populations.

It never performs analysis.

---

### Rule 2

A customer may belong to multiple Monitoring Programs simultaneously.

---

### Rule 3

Monitoring Programs are business configurations.

They do not contain analytical logic.

---

### Rule 4

The Customer Health Engine performs every Customer Health evaluation.

---

### Rule 5

Monitoring Programs may be activated, paused or retired without affecting Customer Health Records.

---

### Rule 6

Changing a Monitoring Program never modifies historical Customer Health.

Only future evaluations are affected.

---

### Rule 7

Monitoring Programs should be reusable across different customer populations.

---

# Relationships

A Monitoring Program references:

* Customer Population
* Business Policies
* Evaluation Schedule
* Business Domains

A Monitoring Program produces:

* Customer Health Evaluations

It does not produce:

* Health Scores
* Recommendations
* Findings

Those are generated exclusively by the Customer Health Engine.

---

# Design Principles

Monitoring Programs separate business configuration from analytical execution.

Business administrators define **what** should be monitored.

BUBU decides **how** monitoring is performed.

This separation allows organizations to modify monitoring strategies without changing analytical behavior or application code.
