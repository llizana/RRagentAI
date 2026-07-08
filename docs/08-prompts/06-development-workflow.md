# Development Workflow

## Purpose

This document defines the official software development workflow for the Renewal & Retention Agent.

Every feature, enhancement, bug fix and refactoring must follow this workflow.

The objective is to maintain a predictable, repeatable and high-quality development process throughout the project.

---

# Overview

Development is performed incrementally.

Each User Story is implemented independently and validated before moving to the next one.

The workflow emphasizes:

* Small changes
* Continuous validation
* Architectural consistency
* Documentation alignment

---

# Development Lifecycle

Every Story follows the same lifecycle.

```text
Backlog

↓

Select Story

↓

Read Documentation

↓

Analyze Existing Implementation

↓

Implementation Plan

↓

Architecture Review

↓

Implementation

↓

Code Review

↓

Validation

↓

Documentation Update

↓

Commit

↓

Next Story
```

No stage should be skipped.

---

# Phase 1 — Select Story

Only one Story should be active at a time.

Before beginning implementation:

* Read the complete Story.
* Understand the business objective.
* Review the acceptance criteria.
* Review the Definition of Done.

Never implement multiple Stories simultaneously.

---

# Phase 2 — Read Documentation

Review all relevant documentation before writing code.

Minimum documentation:

* Software Design Documents
* Architecture Documents
* Development Standards
* AI Development Guides
* Current User Story

Documentation is always the source of truth.

---

# Phase 3 — Analyze Existing Implementation

Search the project for reusable components.

Review:

* Services
* Controllers
* APIs
* Repositories
* React Components
* Utilities
* Configuration

Determine whether the Story extends existing functionality or introduces a new capability.

---

# Phase 4 — Implementation Plan

Prepare an implementation plan before modifying the codebase.

The plan must include:

* Business objective
* Existing components to reuse
* Files to modify
* Files to create
* Architectural impact
* Risks

Large architectural changes require approval before implementation.

---

# Phase 5 — Implementation

Implement incrementally.

Recommended order:

1. Repository
2. Service
3. Controller
4. API
5. Frontend
6. Integration

Keep implementations small and cohesive.

Do not implement functionality outside the Story scope.

---

# Phase 6 — Code Review

Review the implementation using the AI Code Review Guide.

Verify:

* Architecture
* Business Logic
* Naming
* Error Handling
* Acceptance Criteria
* Documentation

Resolve issues before proceeding.

---

# Phase 7 — Validation

Validate:

* Story Acceptance Criteria
* Existing functionality
* Integration points
* User experience

The Story should be fully operational.

---

# Phase 8 — Documentation Update

Update documentation when necessary.

Examples:

* New reusable components
* Public API changes
* Architecture changes
* Configuration changes

Documentation and implementation must remain synchronized.

---

# Phase 9 — Commit

Once validation is complete:

* Prepare a meaningful commit.
* Ensure the working tree is clean.
* Confirm the Story is complete.

Only completed Stories should be committed.

---

# Development Rules

Always:

* Work on one Story at a time.
* Respect architectural boundaries.
* Reuse existing components.
* Keep changes focused.
* Maintain documentation.

Never:

* Mix unrelated changes.
* Skip documentation.
* Introduce duplicate implementations.
* Leave partially implemented features committed.

---

# Success Criteria

A Story is ready to complete when:

* Acceptance Criteria are satisfied.
* Definition of Done is achieved.
* Code Review is approved.
* Documentation is updated.
* Existing functionality remains operational.

---

# Workflow Checklist

Before closing a Story, verify:

✓ Story fully implemented

✓ Acceptance Criteria satisfied

✓ Architecture preserved

✓ Existing components reused

✓ Code reviewed

✓ Documentation updated

✓ Ready for commit

---

# Final Principle

The objective is not to complete Stories as quickly as possible.

The objective is to deliver small, high-quality increments that collectively build a maintainable enterprise platform.

Every Story should leave the project in a better state than it was before.
