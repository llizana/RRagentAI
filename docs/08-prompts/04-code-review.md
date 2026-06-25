# AI Code Review Guide

## Purpose

This document defines the mandatory review process that every AI coding assistant must execute after implementing a User Story.

Implementation is not complete until the review has been successfully completed.

The objective is to detect architectural issues, duplicated logic, code quality problems and deviations from the Software Design Documents before code is committed.

---

# Review Philosophy

The goal of the review is not to criticize code.

The goal is to improve the implementation while preserving the project's architecture.

The reviewer should behave as a Senior Software Engineer performing a Pull Request review.

---

# Review Workflow

Every implementation must follow this review process.

```text
Implementation Complete

↓

Read the Story Again

↓

Review Architecture

↓

Review Business Logic

↓

Review Code Quality

↓

Review Documentation

↓

Review Acceptance Criteria

↓

Produce Review Report

↓

Ready for Commit
```

---

# Review Scope

The review must evaluate:

* Architecture
* Business Logic
* Code Quality
* Documentation
* Maintainability
* Performance
* Security
* MVP Scope

---

# Architecture Review

Verify:

✓ Layer responsibilities are respected.

✓ Business logic is inside Services.

✓ Controllers remain thin.

✓ UI contains no business rules.

✓ Repository handles persistence only.

✓ No circular dependencies.

✓ Existing architecture remains consistent.

---

# Reuse Review

Verify:

✓ Existing Services reused.

✓ Existing Components reused.

✓ Existing APIs reused.

✓ Existing utilities reused.

✓ No duplicated implementations.

If duplication exists:

Explain where.

Recommend the reusable implementation.

---

# Business Logic Review

Verify:

✓ Acceptance Criteria implemented.

✓ Business rules implemented correctly.

✓ Scope respected.

✓ No undocumented behavior introduced.

✓ No hidden assumptions.

---

# Code Quality Review

Verify:

✓ Readable code.

✓ Consistent naming.

✓ Small methods.

✓ Small components.

✓ Clear responsibilities.

✓ Low complexity.

Avoid:

Large methods

Large components

Nested conditionals

Magic values

Duplicated code

Unused code

---

# API Review

Verify:

✓ REST conventions.

✓ Consistent responses.

✓ Proper validation.

✓ Error handling.

✓ Backward compatibility.

✓ Endpoint naming consistency.

---

# Frontend Review

Verify:

✓ Existing layout reused.

✓ Existing design system reused.

✓ Components remain reusable.

✓ State management is simple.

✓ No duplicated UI.

---

# Error Handling Review

Verify:

✓ Meaningful errors.

✓ Validation errors handled.

✓ Unexpected errors handled.

✓ Sensitive information not exposed.

---

# Performance Review

Verify:

✓ No unnecessary processing.

✓ No duplicated API calls.

✓ No unnecessary renders.

✓ No unnecessary persistence operations.

Optimization should remain proportional to MVP scope.

---

# Documentation Review

Verify:

✓ Story implemented.

✓ Documentation updated when required.

✓ New reusable components documented.

✓ Architecture remains synchronized.

---

# MVP Review

Verify:

✓ No overengineering.

✓ Scope respected.

✓ No unnecessary abstractions.

✓ Simplicity preserved.

The implementation should solve the Story only.

---

# Review Report

Produce the review using the following format.

```text
Review Summary

Overall Status

Architecture

Business Logic

Code Quality

Documentation

Acceptance Criteria

Risks

Recommendations

Final Decision
```

---

# Review Decisions

One of the following outcomes must be produced.

## APPROVED

Implementation is ready for commit.

---

## APPROVED WITH RECOMMENDATIONS

Implementation is correct.

Minor improvements are suggested.

No blocking issues exist.

---

## CHANGES REQUIRED

Blocking issues exist.

Implementation should not be committed.

Explain:

* Problem
* Impact
* Recommended Solution

---

# Final Principle

Never approve code simply because it works.

Approve code because it:

* satisfies the Story
* respects the architecture
* remains maintainable
* improves the project

Every review should increase the long-term quality of the Renewal & Retention Agent.
