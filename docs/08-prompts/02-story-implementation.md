# Story Implementation Guide

## Purpose

This document defines the mandatory workflow for implementing a User Story within the Renewal & Retention Agent project.

Every Story implementation must follow this process.

The objective is to ensure architectural consistency, predictable development and high-quality implementations.

---

# Inputs

Before starting any implementation, the AI assistant shall read:

1. Master Implementation Prompt
2. Software Design Documents
3. Architecture Documents
4. Development Standards
5. The User Story to implement

Implementation begins only after understanding all required documentation.

---

# Implementation Workflow

Every Story follows the same sequence.

```text
Read Story

↓

Understand Requirements

↓

Analyze Existing Code

↓

Identify Reusable Components

↓

Implementation Plan

↓

Architecture Validation

↓

Approval (if required)

↓

Implementation

↓

Self Review

↓

Documentation Update

↓

Ready for Commit
```

No step may be skipped.

---

# Phase 1 — Read the Story

Read the Story completely.

Understand:

* Objective
* Business Context
* Scope
* Technical Tasks
* Acceptance Criteria
* Definition of Done

Never implement from the Story title alone.

---

# Phase 2 — Analyze the Existing Project

Search for:

* Existing Services
* Existing Controllers
* Existing APIs
* Existing React Components
* Existing Hooks
* Existing Repositories
* Existing Utilities

Determine whether the requested functionality already exists.

Document the findings.

---

# Phase 3 — Identify Reusable Components

Produce a table similar to:

| Component              | Action |
| ---------------------- | ------ |
| Monitoring Scheduler   | Reuse  |
| Customer Health Engine | Extend |
| Activity Service       | Reuse  |
| New Component          | Create |

Reuse existing implementations whenever possible.

---

# Phase 4 — Implementation Plan

Before writing code, produce an implementation plan.

The plan must contain:

## Files to Modify

List every existing file.

Example:

* backend/src/routes/monitoring.js
* frontend/src/pages/MonitoringPrograms.jsx

---

## Files to Create

List every new file.

Example:

* monitoringConfigurationService.js
* MonitoringConfiguration.jsx

---

## Dependencies

Identify:

* Existing services
* Existing APIs
* Existing UI components

---

## Architectural Impact

Explain:

* Which layers are affected
* Why new components are required
* Why existing components cannot be reused (if applicable)

---

# Phase 5 — Approval

Wait for approval before:

* Creating new architectural layers
* Introducing new modules
* Refactoring existing architecture
* Modifying shared infrastructure

Minor implementation details do not require approval.

---

# Phase 6 — Implementation

Implement incrementally.

Recommended order:

1. Repository
2. Service
3. Controller
4. API
5. Frontend
6. Integration

Keep each change small and reviewable.

---

# Phase 7 — Self Review

After implementation, verify:

* Acceptance Criteria
* Coding Standards
* Architecture
* Naming Consistency
* Error Handling
* Reuse
* Documentation

Correct issues before considering the Story complete.

---

# Phase 8 — Documentation

Update documentation whenever:

* Public APIs change
* Architecture changes
* New configuration is introduced
* New reusable components are added

Documentation must remain synchronized with implementation.

---

# Deliverables

A completed Story should produce:

* Working implementation
* Updated documentation (if required)
* No duplicated logic
* Passing validation
* Clean architecture

---

# Expected AI Response Format

Before implementation, the AI assistant should respond using the following structure.

```text
Story Analysis

Business Objective

Affected Components

Reusable Components

Files to Modify

Files to Create

Implementation Plan

Architectural Impact

Risks

Recommendation

Waiting for Approval...
```

Code generation begins only after this analysis.

---

# Definition of Success

A Story implementation is successful when:

* Acceptance Criteria are satisfied.
* Existing functionality remains operational.
* No duplicate business logic exists.
* Architectural consistency is preserved.
* Documentation remains accurate.
* The implementation is production-ready for the MVP.

---

# Final Principle

Every Story should improve the project incrementally.

The AI assistant should behave like a senior software engineer who values maintainability, simplicity and architectural consistency over implementation speed.
