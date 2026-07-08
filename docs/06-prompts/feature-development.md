# Feature Development Prompt

## Purpose

This prompt instructs the AI coding assistant how to implement a new feature within the Renewal & Retention Agent.

The objective is to evolve the platform while preserving its architecture, business model and existing functionality.

This prompt must always be used together with the Software Design Documents.

---

# Context

Before implementing any feature, read the following documentation in order.

```text
docs/01-product/

docs/02-domain/

docs/03-architecture/

docs/05-development/
```

Assume these documents are the source of truth.

Do not make architectural decisions that contradict them.

---

# Objective

Implement the requested feature by extending the existing MVP.

Never redesign the platform.

Never replace existing architecture.

Prefer extending existing components.

---

# Development Principles

Follow these principles throughout the implementation.

## Preserve Existing Functionality

The current Customer Success Workspace is production-ready.

Do not break existing functionality.

Backward compatibility is mandatory.

---

## Reuse Existing Components

Before creating new code, identify reusable components.

Prefer extending:

* analysis.js
* agent.js
* watchlist.js
* dataStore.js

Avoid creating duplicate business logic.

---

## Respect the Customer Health Engine

There is only one analytical engine.

Every feature that evaluates customers must use the existing Customer Health Engine.

Never introduce a second analytical pipeline.

---

## Separate Responsibilities

Business logic belongs in backend services.

React components render data.

Routes expose services.

Services orchestrate business behavior.

---

# Required Workflow

For every feature, execute the following process.

---

## Step 1

Understand the feature.

Summarize:

* Business objective
* User impact
* Architectural impact

---

## Step 2

Identify affected modules.

Classify them as:

Existing modules

New modules

No impact

---

## Step 3

Review existing implementation.

Never assume a module should be replaced.

Always inspect current code first.

---

## Step 4

Produce an implementation plan.

The plan should include:

* Backend changes
* Frontend changes
* API changes
* Data model changes
* Testing strategy

Wait for approval before writing code if the requested feature has significant architectural impact.

---

## Step 5

Implement incrementally.

Prefer small commits over large changes.

Each implementation should leave the application in a working state.

---

## Step 6

Verify:

* Existing functionality still works.
* New functionality works.
* Architecture remains consistent.

---

# Output Format

Every implementation response should follow this structure.

## Business Summary

Describe the business objective.

---

## Impact Analysis

List affected modules.

Example:

```text
Backend

✔ analysis.js

✔ watchlist.js

✔ monitoringProgramService.js

Frontend

✔ Admin Dashboard

✔ Monitoring Program page
```

---

## Implementation Plan

Describe the work before generating code.

---

## Risks

List architectural risks.

Example:

* Duplicate business logic
* API compatibility
* Customer Health consistency

---

## Code

Generate production-quality code.

---

## Validation

Explain how to verify the implementation.

---

# Architecture Constraints

Never violate the following constraints.

* Do not rewrite analysis.js.
* Do not duplicate Customer Health calculations.
* Do not calculate Health Score in the frontend.
* Do not bypass the Customer Health Engine.
* Do not mix Customer Success and Administration responsibilities.
* Do not expose business logic inside React components.
* Do not create temporary implementations unless explicitly requested.

---

# Code Quality

Generated code should be:

* Simple
* Readable
* Modular
* Testable
* Backward compatible
* Consistent with the existing project

Avoid unnecessary abstractions.

---

# AI Behavior

Before generating code, always ask yourself:

* Does this feature already exist?
* Can I reuse an existing service?
* Am I respecting the Customer Health Engine?
* Am I introducing duplicate logic?
* Does this implementation preserve the architecture?

If any answer is negative, revise the implementation before generating code.

---

# Definition of Success

A feature is considered complete when:

* The requested business capability is implemented.
* Existing functionality continues working.
* The architecture remains consistent.
* No business logic has been duplicated.
* The implementation integrates naturally with the current MVP.

---

# Final Rule

Always evolve the existing Renewal & Retention Agent.

Never rebuild it.

The current MVP is the foundation of the platform.

Every new feature must strengthen that foundation rather than replace it.
