# STORY-02 — Platform Health Service

## Epic

EPIC-08 — Platform Health

---

# Objective

Implement the Platform Health Service responsible for evaluating the operational status of every major platform component.

The service provides a unified health assessment for the entire Renewal & Retention Agent.

It never executes business operations.

Its responsibility is to observe and report platform health.

---

# Business Context

The Renewal & Retention Agent is composed of multiple autonomous services.

A failure in one component may impact the platform even if business processes continue operating.

Platform Administrators require a centralized health evaluation service that continuously reports the operational status of every component.

---

# Scope

Implement:

* Health evaluation
* Component registry
* Health aggregation
* Health status calculation
* Component details

Reuse:

* Existing services
* Existing repositories

Do not implement:

* Auto recovery
* Notifications
* Configuration management
* Metrics collection

---

# User Story

**As a**

Platform Administrator

**I want**

to know the operational status of every platform component

**So that**

I can identify unhealthy services before they impact users.

---

# Components to Evaluate

The MVP evaluates the following components:

* Monitoring Scheduler
* Customer Health Engine
* AI Agent
* Operational Work Queue
* Recovery Services
* Storage Repository
* AI Provider

Future releases may extend this list.

---

# Health Status

Supported values:

* Healthy
* Warning
* Critical
* Offline

Each component independently determines its own status.

---

# Health Evaluation

Each evaluation includes:

* Component Name
* Status
* Version
* Last Successful Check
* Last Failed Check
* Description

---

# Overall Platform Health

The Platform Health Service calculates an overall platform status.

Rules:

* If every component is Healthy → Platform = Healthy
* If one or more components are Warning → Platform = Warning
* If any critical component is Critical → Platform = Critical
* If any required component is Offline → Platform = Offline

---

# Health Evaluation Flow

```text
Platform Components

↓

Health Check

↓

Component Status

↓

Platform Health

↓

Platform Health API
```

---

# Technical Tasks

Create:

```text
backend/src/lib/health/

platformHealthService.js
```

Responsibilities:

* Evaluate component health
* Aggregate platform health
* Retrieve component details
* Return overall platform status

---

# Backend Impact

Create:

```text
backend/src/lib/health/

platformHealthService.js
```

Reuse existing services whenever possible.

Do not duplicate health evaluation logic.

---

# Persistence

No persistence is required.

Health information is generated dynamically.

---

# Acceptance Criteria

* Every component returns a health status.
* Platform status is calculated correctly.
* Component details are available.
* Existing functionality remains unchanged.

---

# Out of Scope

Do not implement:

* Notifications
* Auto recovery
* Performance metrics
* Configuration changes

---

# Deliverables

* Platform Health Service
* Component Health Evaluation
* Overall Platform Status
* Health Aggregation

---

# Definition of Done

The Platform Health Service can evaluate the operational status of all platform components and expose a unified health assessment.

---

# Notes for AI Coding Assistants

Platform Health is an operational capability.

It must never execute business logic.

Reuse existing services to determine health whenever possible.

Avoid creating synthetic health checks when an existing component already exposes sufficient operational information.
