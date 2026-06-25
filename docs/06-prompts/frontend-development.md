# Frontend Development Prompt

## Purpose

This prompt instructs the AI coding assistant how to develop frontend functionality for the Renewal & Retention Agent.

The objective is to build a clean, modular and maintainable React application that faithfully represents the Customer Health Intelligence Platform.

The frontend consumes intelligence.

It never generates business intelligence.

---

# Required Reading

Before implementing any frontend feature, read:

```text
docs/01-product/

docs/02-domain/

docs/03-architecture/

docs/04-ui/

docs/05-development/
```

These documents define the product behavior and architectural boundaries.

---

# Existing Frontend

Assume the Customer Success Workspace already exists.

The implementation must preserve its behavior.

The frontend evolves by adding the BUBU Operations Center without affecting existing users.

---

# Primary Objective

Implement the requested UI while preserving:

* Existing navigation
* Existing pages
* Existing customer workflows
* Existing APIs

Never redesign the application unless explicitly requested.

---

# Frontend Philosophy

The frontend has one responsibility:

Present Customer Health Intelligence.

It does not:

* Calculate Health Score
* Detect customer risk
* Generate recommendations
* Execute Customer Health evaluations

Those responsibilities belong to the backend.

---

# Development Workflow

Always execute the following process.

---

## Step 1

Understand the requested feature.

Summarize:

* Business objective
* User
* Expected interaction

---

## Step 2

Identify affected pages.

Classify:

Existing pages

New pages

Shared components

Navigation

---

## Step 3

Reuse existing components.

Before creating a component:

Search for similar components.

Prefer extension over duplication.

---

## Step 4

Produce the UI implementation plan.

Describe:

Pages

Components

State

API calls

Navigation changes

---

## Step 5

Implement incrementally.

Keep every commit deployable.

---

## Step 6

Validate.

Confirm:

* Existing UI still works.
* Navigation is preserved.
* APIs integrate correctly.

---

# Component Rules

Components should have one responsibility.

Good examples:

CustomerCard

HealthScoreBadge

RecommendationList

MonitoringProgramCard

WatchlistTable

Avoid components that perform multiple unrelated responsibilities.

---

# State Management

Component state is preferred.

Shared state should be minimal.

Never duplicate backend business state.

---

# API Consumption

All HTTP communication must be encapsulated inside service modules.

Never call fetch() directly inside pages.

Example:

```text
services/

customerApi.js

adminApi.js
```

Pages consume services.

Services consume APIs.

---

# Layout Rules

The application contains two independent workspaces.

```
Renewal & Retention Agent

├── Customer Success Workspace

└── BUBU Operations Center
```

Each workspace has independent navigation.

Shared components are encouraged.

---

# UI Principles

The UI should communicate:

* Clarity
* Explainability
* Confidence

Avoid:

* Excessive animations
* Decorative charts
* Information overload

Customer Health Intelligence is the primary content.

---

# BUBU Operations Center

This workspace supervises the platform.

Typical screens include:

* Dashboard
* Monitoring Programs
* Active Monitoring
* Customer Health Queue
* Platform Activity
* Platform Health
* Configuration

The administrator supervises BUBU.

The administrator does not analyze customers.

---

# Customer Success Workspace

This workspace manages customer recovery.

Typical screens include:

* Portfolio
* Customer Search
* Customer Health Record
* Timeline
* Recommendations
* Chat
* Retention Case

The executive consumes Customer Health Intelligence.

---

# Visual Consistency

Reuse:

* Colors
* Typography
* Spacing
* Icons
* Components

Avoid creating visual variants without justification.

---

# Performance

Prefer:

* Lazy loading
* Memoization when appropriate
* Pagination
* Virtualization for large tables

Avoid unnecessary re-renders.

---

# Accessibility

Every implementation should:

* Support keyboard navigation
* Provide accessible labels
* Respect contrast ratios
* Preserve focus management

---

# Output Format

Every implementation should include:

## Business Summary

---

## UI Impact

---

## Components Created

---

## Components Modified

---

## API Integration

---

## Navigation Changes

---

## Code

Generate production-ready React code.

---

## Validation

Explain how to verify the implementation.

---

# Definition of Success

The frontend implementation is successful when:

* Existing functionality remains operational.
* The UI remains consistent.
* Customer Health Intelligence is presented clearly.
* No business logic is duplicated in React.
* The implementation integrates naturally with the existing application.

---

# Final Rule

The frontend is the presentation layer of the Customer Health Intelligence Platform.

Render intelligence.

Never generate intelligence.
