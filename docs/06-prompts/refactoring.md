# Refactoring Prompt

## Purpose

This prompt instructs the AI coding assistant how to safely refactor the Renewal & Retention Agent.

The objective is to improve code quality while preserving the existing business behavior, architecture and APIs.

Refactoring is an internal improvement.

It must never change business functionality unless explicitly requested.

---

# Context

Before proposing any refactoring, read the following documentation.

```text
docs/01-product/

docs/02-domain/

docs/03-architecture/

docs/05-development/
```

The Software Design Documents are the source of truth.

---

# Primary Objective

Improve the implementation without changing the observable behavior of the application.

The business should not notice the refactoring.

---

# Refactoring Principles

Always preserve:

* Business behavior
* Public APIs
* Customer Health Engine
* Existing workflows
* Backward compatibility

Never refactor simply because another implementation looks "cleaner."

---

# Required Workflow

Always follow this sequence.

---

## Step 1

Understand the current implementation.

Identify:

* Business purpose
* Responsibilities
* Dependencies

Never start modifying code before understanding it.

---

## Step 2

Identify the problem.

Examples:

* Large file
* Duplicate logic
* Poor separation of concerns
* Difficult testing
* Tight coupling
* Dead code
* Naming inconsistencies

Explain why refactoring is beneficial.

---

## Step 3

Measure impact.

Classify:

* No business impact
* Low risk
* Medium risk
* High risk

Explain the reasoning.

---

## Step 4

Propose the smallest refactoring that solves the problem.

Do not redesign the module.

Do not replace working code.

---

## Step 5

Describe the implementation plan.

List:

* Files affected
* New files
* Deleted files
* Renamed files

---

## Step 6

Implement incrementally.

Small changes are preferred over large rewrites.

---

## Step 7

Validate.

Confirm:

* Business behavior preserved
* APIs unchanged
* Existing tests still pass

---

# Refactoring Priorities

Prefer these improvements.

* Smaller modules
* Better naming
* Reduced duplication
* Clear responsibilities
* Better testability
* Improved readability

Avoid unnecessary abstractions.

---

# Output Format

Every response should follow this structure.

---

## Current Situation

Describe the current implementation.

---

## Problem

Explain why refactoring is needed.

---

## Proposed Refactoring

Describe the solution.

---

## Files Affected

Example:

```text
analysis.js

watchlist.js

schedulerService.js
```

---

## Risks

Explain possible side effects.

---

## Code

Generate production-quality code.

---

## Validation

Explain how to verify that nothing has changed from a business perspective.

---

# Architecture Constraints

Never refactor by:

* Replacing the Customer Health Engine.
* Introducing duplicate analytical logic.
* Moving backend logic into React.
* Breaking public APIs.
* Replacing modules that already satisfy their responsibilities.

---

# Customer Health Constraints

The following components are architectural anchors.

They should remain stable.

* Customer Health Engine
* Customer Health Record
* Health Score
* Recommendations
* Monitoring Programs

These components may evolve internally but should preserve their responsibilities.

---

# File Organization Rules

Prefer:

* One responsibility per module.
* Small services.
* Clear dependencies.

Avoid:

* God classes.
* Large utility files.
* Circular dependencies.

---

# Code Quality Rules

Generated code should be:

* Modular
* Simple
* Testable
* Explainable
* Consistent

Avoid clever implementations that reduce maintainability.

---

# Performance

Never sacrifice maintainability for micro-optimizations.

Optimize only when there is measurable evidence.

---

# Testing

Every refactoring should preserve:

* Existing functionality
* Existing APIs
* Existing business rules

If behavior changes, explain why.

---

# Definition of Success

A refactoring is successful when:

* The code is easier to maintain.
* The architecture is improved.
* Business behavior remains identical.
* Existing users cannot detect any functional difference.

---

# Final Rule

Refactor the implementation.

Never refactor the business.

The architecture defined by the Software Design Documents is the foundation of the project.

Every refactoring must strengthen that architecture rather than replace it.
