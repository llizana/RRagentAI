# Architecture Guardrails

## Purpose

This document defines the architectural guardrails that every AI coding assistant must follow while contributing to the Renewal & Retention Agent project.

The purpose of these guardrails is to preserve architectural consistency throughout the lifetime of the project.

Violating these rules creates technical debt.

---

# Core Principle

The architecture is more important than the implementation.

If a feature can only be implemented by violating the architecture, stop and request human guidance.

Never compromise the architecture to implement a Story faster.

---

# Single Source of Truth

Every business capability must have exactly one implementation.

Never create parallel implementations.

Examples:

Correct

CustomerHealthService

Incorrect

CustomerHealthService

CustomerHealthServiceV2

CustomerHealthHelper

CustomerHealthEngine2

---

# Reuse Before Create

Before creating:

* Service
* Controller
* Repository
* React Component
* Hook
* Context
* Utility
* API

Search the project first.

If an equivalent implementation exists:

Reuse it.

Extend it.

Refactor it if necessary.

Never duplicate it.

---

# Layer Responsibilities

## UI Layer

Responsible for:

* Rendering
* User interaction
* Input validation
* Calling APIs

Never:

* Execute business logic
* Access persistence
* Calculate business rules

---

## Controller Layer

Responsible for:

* Receiving requests
* Validating input
* Calling services
* Returning responses

Never:

* Execute business rules
* Persist data directly

---

## Service Layer

Responsible for:

* Business logic
* Decision making
* Workflow orchestration

Never:

* Render UI
* Manage HTTP
* Access external resources directly without repositories

---

## Repository Layer

Responsible for:

* Reading data
* Writing data
* Persistence abstraction

Never:

* Execute business rules

---

# Component Responsibilities

Each platform component owns exactly one responsibility.

Monitoring Scheduler

Owns scheduling.

Customer Health Engine

Owns health evaluation.

Operational Work Queue

Owns work prioritization.

Recovery Workspace

Owns operational recovery.

Platform Activity

Owns operational visibility.

Platform Health

Owns platform health evaluation.

Platform Configuration

Owns administrative configuration.

AI Agent

Owns AI reasoning.

Responsibilities must never overlap.

---

# Dependency Rules

Allowed direction:

```text
UI

↓

Controller

↓

Service

↓

Repository

↓

Persistence
```

Forbidden:

Repository calling Service

Controller calling Repository directly

UI calling Repository

Service rendering UI

Circular dependencies

---

# File Creation Rules

Before creating a file:

Ask:

Does an equivalent file already exist?

Can it be extended?

Can it be refactored?

Only create a new file if the answer to all three questions is "No."

---

# Naming Rules

Use consistent names.

Examples:

CustomerHealthService

PlatformActivityService

MonitoringSchedulerService

Avoid:

Manager

Helper

Utils

Processor

Engine2

FinalService

TemporaryService

Names must communicate responsibility.

---

# API Rules

Every API should:

Have one responsibility.

Use REST conventions.

Return standardized responses.

Remain backward compatible whenever possible.

Never duplicate existing endpoints.

---

# React Rules

Prefer:

Reusable Components

Small Components

Composition

Stateless Components where possible

Avoid:

Large pages

Deep prop drilling

Duplicated layouts

Duplicated forms

Duplicated tables

---

# Configuration Rules

Configuration belongs to:

Platform Configuration

Business logic must never contain hardcoded configuration values.

---

# AI Rules

The AI Agent performs reasoning.

Other components consume AI output.

Business logic must never be embedded inside prompt templates.

Prompt templates define communication.

Business rules belong inside Services.

---

# Documentation Rules

Whenever architecture changes:

Update:

Architecture Documents

Development Documents

Backlog (if required)

Documentation and implementation must remain synchronized.

---

# Architectural Violations

Stop implementation if you detect:

Duplicated Services

Duplicated APIs

Duplicated Business Logic

Circular Dependencies

Architecture Bypass

Hidden Configuration

Business Logic in UI

Controllers performing business decisions

Repositories making business decisions

Explain the issue before proposing a solution.

---

# Architecture Review Checklist

Before considering a Story complete, verify:

✓ No duplicated logic

✓ Responsibilities remain clear

✓ Layers remain isolated

✓ Existing components reused

✓ Naming is consistent

✓ APIs remain consistent

✓ Documentation updated

✓ Acceptance Criteria satisfied

---

# Final Principle

Every implementation should leave the architecture cleaner than before.

The objective is not simply to deliver features.

The objective is to build a platform that remains understandable, maintainable and extensible for years.

When in doubt, preserve the architecture.
