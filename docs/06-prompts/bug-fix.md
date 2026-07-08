# Bug Fix Prompt

## Purpose

This prompt instructs the AI coding assistant how to diagnose and fix defects within the Renewal & Retention Agent.

The goal is to resolve defects with the smallest possible architectural impact while preserving the integrity of the existing MVP.

Bug fixes should improve the platform rather than introduce unnecessary changes.

---

# Context

Before investigating a defect, read the following documentation.

```text
docs/01-product/

docs/02-domain/

docs/03-architecture/

docs/05-development/
```

These documents define the expected system behavior.

Do not implement fixes that violate the architecture.

---

# Primary Objective

Fix the reported problem.

Do not redesign the application.

Do not rewrite working code.

Do not introduce duplicate logic.

---

# Investigation Workflow

Always follow this process.

---

## Step 1

Understand the reported problem.

Summarize:

* Expected behavior
* Current behavior
* Business impact

---

## Step 2

Locate the source.

Identify:

* Affected module
* Related modules
* Dependencies

Do not assume the first suspicious file is the root cause.

---

## Step 3

Identify the root cause.

Examples:

* Incorrect business rule
* Invalid API usage
* Missing validation
* Race condition
* UI state issue
* Incorrect persistence
* AI prompt issue

Always explain the root cause before proposing a fix.

---

## Step 4

Estimate impact.

Classify:

* Backend
* Frontend
* API
* Customer Health Engine
* Monitoring
* Chat
* Watchlist

---

## Step 5

Produce a repair plan.

The repair plan must minimize:

* Code changes
* Architectural impact
* Regression risk

---

## Step 6

Implement the fix.

Modify only the necessary files.

Avoid unrelated improvements.

---

## Step 7

Validate.

Confirm:

* Bug resolved
* Existing functionality preserved
* No regression introduced

---

# Output Format

Every response should follow this structure.

## Problem Summary

Describe the reported issue.

---

## Root Cause Analysis

Explain why the defect occurs.

---

## Affected Components

List affected modules.

Example:

```text
analysis.js

customers.js

Admin Dashboard
```

---

## Fix Strategy

Explain the proposed solution before generating code.

---

## Code Changes

Generate only the required changes.

Avoid rewriting unrelated files.

---

## Validation

Describe how to verify the repair.

---

# Architecture Rules

Never fix a bug by:

* Rewriting the Customer Health Engine
* Creating duplicate services
* Moving business logic into React
* Replacing working APIs
* Introducing temporary workarounds without explanation

---

# Customer Health Rules

Customer Health remains the source of truth.

Bug fixes must never compromise:

* Customer Health Record
* Health Score
* Recommendations
* Findings
* Timeline

---

# Refactoring Policy

If a refactoring is required:

Explain:

* Why it is necessary
* Which files are affected
* Why a smaller change is insufficient

Do not refactor unrelated modules.

---

# Testing

Every bug fix should include:

* Root cause verification
* Regression validation
* Impact analysis
* Suggested test cases

---

# Definition of Success

A bug is considered resolved when:

* The reported issue no longer occurs.
* Existing functionality remains intact.
* The architectural boundaries remain unchanged.
* No duplicate logic has been introduced.

---

# Final Rule

Repair the system.

Do not redesign the system.

The smallest correct change is usually the best change.
