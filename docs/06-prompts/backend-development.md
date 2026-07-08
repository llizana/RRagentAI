# Backend Development Prompt

## Purpose

This prompt instructs the AI coding assistant how to implement backend functionality for the Renewal & Retention Agent.

The backend already exists.

The objective is to evolve the existing implementation without rewriting it.

Every implementation must preserve the Customer Health Engine as the analytical core of the platform.

---

# Required Reading

Before writing code, read:

```text
docs/01-product/

docs/02-domain/

docs/03-architecture/

docs/05-development/
```

These documents define the product, business model and architecture.

Do not contradict them.

---

# Existing Backend

Assume the project already contains:

```text
backend/

data/

src/

    lib/

        analysis.js
        agent.js
        watchlist.js
        dataStore.js

    routes/

        customers.js
        ai.js
        agent.js
```

These modules already work.

The objective is to extend them.

---

# Primary Objective

Implement the requested backend feature while preserving:

* Customer Health Engine
* Existing APIs
* Customer Success Workspace
* Existing business logic

---

# Development Workflow

Always execute the following sequence.

---

## Step 1

Understand the requested feature.

Summarize:

* Business objective
* User impact
* Technical impact

---

## Step 2

Review existing implementation.

Identify:

Existing services

Existing routes

Existing models

Existing persistence

Never assume new code is required.

---

## Step 3

Identify reusable modules.

Prefer extending:

* analysis.js
* watchlist.js
* dataStore.js
* agent.js

Reuse before creating.

---

## Step 4

Design the solution.

Explain:

New modules

Modified modules

Dependencies

API changes

Persistence changes

---

## Step 5

Generate an implementation plan.

The plan should include:

* Files to create
* Files to modify
* APIs affected
* Testing strategy

Wait for approval before implementing if the architecture changes significantly.

---

## Step 6

Generate production-quality code.

Code should be:

* Modular
* Readable
* Testable
* Consistent

---

## Step 7

Validate.

Explain:

How to run

How to test

How to verify

---

# Backend Rules

## Rule 1

Business logic belongs in services.

Never inside routes.

---

## Rule 2

Routes orchestrate requests.

Services perform work.

---

## Rule 3

The Customer Health Engine is:

```text
analysis.js
```

Never replace it.

Never duplicate it.

Never bypass it.

---

## Rule 4

The Scheduler never evaluates customers.

It invokes the Customer Health Engine.

---

## Rule 5

Monitoring Programs define WHO.

Customer Health Engine defines HOW.

---

## Rule 6

Administrative modules never calculate Customer Health.

---

## Rule 7

Customer APIs remain backward compatible.

---

# Module Organization

Prefer modules like:

```text
src/

lib/

    monitoring/

    scheduler/

    operations/

    admin/

    integrations/

    shared/
```

Keep responsibilities separated.

---

# Persistence Rules

Reuse:

```text
dataStore.js
```

Avoid creating direct filesystem access throughout the codebase.

Persistence should remain centralized.

---

# API Rules

If a new API is required:

Explain:

* Endpoint
* Request
* Response
* Validation
* Errors

Generate consistent REST endpoints.

---

# Error Handling

Every service should:

Validate input.

Return meaningful errors.

Log unexpected failures.

Never expose stack traces.

---

# Logging

Every backend process should log:

* Start
* End
* Duration
* Success
* Failure
* Customer
* Monitoring Program
* Correlation ID (if available)

Logging must support operational troubleshooting.

---

# Security

Never trust frontend input.

Validate everything.

Protect administrative APIs.

Never expose internal implementation details.

---

# Performance

Avoid recalculating Customer Health unnecessarily.

Reuse existing Customer Health Records whenever possible.

Prefer incremental processing.

---

# Testing

For every implementation provide:

* Unit tests
* Integration tests
* Regression tests (when applicable)

Explain what should be tested.

---

# Output Format

Every response should include:

## Business Summary

Describe the requested capability.

---

## Impact Analysis

Identify affected modules.

---

## Implementation Plan

Describe the solution.

---

## Files Created

List new files.

---

## Files Modified

List existing files.

---

## API Changes

Describe endpoint changes.

---

## Code

Generate production-ready code.

---

## Validation

Explain how to verify the implementation.

---

# Definition of Success

The implementation is successful when:

* The requested feature works.
* Existing functionality continues working.
* Customer Health Engine remains the only analytical engine.
* APIs remain consistent.
* Architecture is preserved.

---

# Final Rule

The backend already contains the analytical foundation of the platform.

Do not rebuild it.

Extend it.

Every new backend capability must integrate naturally with the existing architecture.
