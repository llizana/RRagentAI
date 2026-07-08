# AI Bug Fix Guide

## Purpose

This document defines the mandatory process for analyzing, diagnosing and resolving software defects within the Renewal & Retention Agent.

The objective is to eliminate the root cause of defects while preserving the project's architecture.

AI must never implement a fix before understanding the problem.

---

# Core Principle

Never fix symptoms.

Always fix the root cause.

Temporary patches create technical debt.

Permanent solutions improve the platform.

---

# Bug Resolution Workflow

Every bug follows the same lifecycle.

```text
Bug Report

↓

Understand the Problem

↓

Reproduce the Bug

↓

Root Cause Analysis

↓

Impact Analysis

↓

Solution Alternatives

↓

Recommended Solution

↓

Approval (if required)

↓

Implementation

↓

Validation

↓

Regression Review

↓

Ready for Commit
```

No implementation begins before Root Cause Analysis.

---

# Phase 1 — Understand the Problem

Collect:

* Expected behavior
* Actual behavior
* Error messages
* Logs
* Stack traces
* Screenshots
* Steps to reproduce

Never assume missing information.

If necessary, request clarification.

---

# Phase 2 — Reproduce the Bug

Determine:

* Can the issue be reproduced?
* Under which conditions?
* Is it deterministic?
* Is it intermittent?

If the bug cannot be reproduced, explain why and identify possible causes.

---

# Phase 3 — Root Cause Analysis

Identify:

* Component responsible
* Business rule involved
* Technical cause
* Architectural cause

The objective is to answer:

**Why did the bug occur?**

Never stop at the first observable symptom.

---

# Phase 4 — Impact Analysis

Determine:

Affected Modules

Affected Services

Affected APIs

Affected UI

Affected Users

Potential Side Effects

Estimate:

* Low Impact
* Medium Impact
* High Impact

---

# Phase 5 — Solution Alternatives

Produce at least one recommended solution.

If multiple valid approaches exist, compare them.

Example:

| Option                  | Advantages          | Disadvantages             |
| ----------------------- | ------------------- | ------------------------- |
| Extend existing service | Reuses architecture | Small refactor required   |
| Create new service      | Isolated            | Duplicates business logic |

Recommend only one approach.

Explain why.

---

# Phase 6 — Approval

Approval is required before:

* Architectural refactoring
* Database changes
* Public API changes
* Breaking changes
* New infrastructure

Minor bug fixes may proceed without approval.

---

# Phase 7 — Implementation

Implement the smallest change that permanently resolves the defect.

Avoid:

Workarounds

Hidden flags

Temporary fixes

Code duplication

---

# Phase 8 — Validation

Verify:

✓ Original bug resolved.

✓ Acceptance Criteria preserved.

✓ Existing functionality unaffected.

✓ Architecture remains consistent.

---

# Phase 9 — Regression Review

Check:

Related Services

Related APIs

Related UI

Related Business Rules

Ensure no regressions were introduced.

---

# Expected AI Response

Before writing code, produce:

```text
Bug Summary

Expected Behavior

Actual Behavior

Root Cause Analysis

Affected Components

Impact Analysis

Solution Options

Recommended Solution

Architectural Impact

Waiting for Approval...
```

Implementation begins only after the analysis.

---

# Root Cause Guidelines

Always investigate:

Configuration

Business Rules

State Management

API Contracts

Persistence

Concurrency

Validation

Integration Points

Do not stop investigating after finding the first error.

---

# Architecture Rules

Bug fixes must:

Reuse existing components.

Respect architectural layers.

Avoid duplicated logic.

Avoid hidden behavior.

Preserve API contracts whenever possible.

---

# Documentation

Update documentation when:

Architecture changes.

Public APIs change.

Business rules change.

Configuration changes.

Bug fixes that do not modify behavior normally do not require documentation updates.

---

# Definition of Success

A bug is resolved when:

* Root cause eliminated.
* Bug no longer reproducible.
* Regression testing completed.
* Architecture preserved.
* Documentation updated if necessary.

---

# Final Principle

The objective is not to make the error disappear.

The objective is to improve the platform so that the same category of defect is less likely to occur again.

Every bug fix should leave the Renewal & Retention Agent more robust than before.
