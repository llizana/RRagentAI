# Coding Rules

## Purpose

This document defines the mandatory development rules for the Renewal & Retention Agent.

Every implementation must follow these rules.

These rules have higher priority than implementation preferences.

The objective is to preserve a clean architecture while allowing the platform to evolve.

---

# Development Philosophy

The platform evolves through extension.

Existing business capabilities should be reused whenever possible.

Avoid replacing working components.

Avoid introducing duplicate logic.

Every implementation should improve the platform without increasing architectural complexity.

---

# Architecture Rules

## Rule 1

There is only one Customer Health Engine.

The analytical implementation lives in:

```text
backend/src/lib/analysis.js
```

No additional Customer Health calculation modules may be created.

---

## Rule 2

Every Customer Health evaluation must execute through the Customer Health Engine.

Examples:

* Manual evaluation
* Scheduled evaluation
* Monitoring Program
* Future integrations

All follow the same execution path.

---

## Rule 3

Business logic belongs in backend services.

Frontend components never calculate:

* Health Score
* Recommendations
* Risk
* Findings

The frontend renders existing intelligence only.

---

## Rule 4

The Chat never becomes the analytical engine.

Chat responsibilities are limited to:

* Explain Customer Health
* Explain Recommendations
* Explain Findings
* Answer business questions

Chat never creates Customer Health.

---

## Rule 5

Monitoring Programs never evaluate customers.

Monitoring Programs only define:

* Customer population
* Evaluation frequency
* Business filters

The Scheduler invokes the Customer Health Engine.

---

# Backend Rules

## Rule 6

Never rewrite existing modules unless absolutely necessary.

Prefer extending existing functionality.

---

## Rule 7

Existing public APIs must remain backward compatible.

Customer Success functionality must continue working after every implementation phase.

---

## Rule 8

Every new backend capability belongs to its own module.

Examples:

```text
monitoring/

scheduler/

operations/

admin/
```

Avoid creating large utility files.

---

## Rule 9

Business services should remain stateless.

Persistent information belongs in storage.

---

## Rule 10

Shared functionality belongs under:

```text
backend/src/lib/shared/
```

Avoid duplicate helper functions.

---

# Frontend Rules

## Rule 11

Customer Success Workspace and BUBU Operations Center are independent workspaces.

They may share components but not responsibilities.

---

## Rule 12

Business logic must never be duplicated in React components.

Components render.

Backend decides.

---

## Rule 13

Pages orchestrate components.

Components should remain small and reusable.

---

## Rule 14

Every API call should be encapsulated inside a service.

Never call backend endpoints directly from components.

---

# API Rules

## Rule 15

Separate Customer APIs from Administrative APIs.

Examples:

```text
/api/customers

/api/ai

/api/admin
```

Administrative functionality should never be mixed with Customer Success endpoints.

---

## Rule 16

Customer Health Records are read-only through public APIs.

Only the Customer Health Engine may update Customer Health.

---

## Rule 17

Administrative APIs orchestrate execution.

They never perform Customer Health calculations.

---

# Customer Health Rules

## Rule 18

Customer Health is immutable from the perspective of business users.

Users execute recovery actions.

Future evaluations update Customer Health.

---

## Rule 19

Every Recommendation must originate from Customer Health.

Recommendations never exist independently.

---

## Rule 20

Every Recommendation must be explainable.

Evidence must always exist.

---

## Rule 21

Health Score is always derived.

It is never manually edited.

---

# Monitoring Rules

## Rule 22

A customer may belong to multiple Monitoring Programs.

---

## Rule 23

Monitoring Programs never modify Customer Health.

They schedule evaluations only.

---

## Rule 24

The Scheduler must prevent duplicate executions.

---

## Rule 25

Background execution must never block Customer Success operations.

---

# Code Organization

Follow this responsibility hierarchy:

```text
UI

↓

Routes

↓

Services

↓

Customer Health Engine

↓

Persistence
```

Each layer depends only on the layer immediately below it.

---

# Error Handling

Every service must:

* Validate inputs.
* Return meaningful errors.
* Never expose internal implementation details.
* Log unexpected failures.

---

# Logging

Every background execution should record:

* Start time
* End time
* Trigger source
* Monitoring Program
* Customers evaluated
* Execution status
* Errors

The objective is complete operational traceability.

---

# Testing

Every new capability should include:

* Unit tests
* Integration tests
* Regression tests for existing functionality

No implementation should reduce current coverage.

---

# AI Integration

AI is responsible for:

* Explaining
* Summarizing
* Recommending

AI is not responsible for:

* Persisting business data
* Updating Customer Health directly
* Executing business actions
* Managing portfolios

---

# Performance

Prefer incremental processing.

Avoid recalculating Customer Health unnecessarily.

Reuse existing Customer Health Records whenever possible.

Only re-evaluate customers whose business signals have changed or whose Monitoring Program requires a scheduled evaluation.

---

# Backward Compatibility

Every implementation must preserve:

* Existing APIs
* Existing Customer Health Engine
* Existing Customer Success Workspace
* Existing data format whenever possible

The MVP should continue operating throughout the entire evolution.

---

# Definition of Good Code

Good code in this project has the following characteristics:

* Simple
* Modular
* Explainable
* Reusable
* Testable
* Backward compatible
* Domain-oriented

The objective is not to build more code.

The objective is to build a maintainable Customer Health Intelligence Platform.

---

# Golden Rule

The Customer Health Engine is the analytical heart of the platform.

Every new capability should either:

* Configure it,
* Invoke it,
* Or consume its output.

No feature should bypass or duplicate the Customer Health Engine.
