# Project Structure

## Purpose

This document defines the target project structure for the evolution of the current Renewal & Retention Agent MVP.

The objective is to preserve the existing implementation while organizing new functionality into cohesive modules.

This document is the implementation reference for developers and AI coding assistants.

---

# Guiding Principle

The existing application is the foundation of the platform.

The project must evolve through extension rather than replacement.

Existing functionality should be reused whenever possible.

Business logic must remain centralized within the Customer Health Engine.

---

# Repository Structure

```text
SalesForceIA/

backend/
frontend/
docs/
```

Only the backend and frontend evolve.

---

# Backend Structure

```text
backend/

data/

    customer-health-history/

    contracts/

    policies/

    findings/

    assignments.json

src/

    lib/

        analysis.js
        agent.js
        watchlist.js
        dataStore.js

        monitoring/
            monitoringProgramService.js

        scheduler/
            schedulerService.js
            executionHistoryService.js

        operations/
            operationsService.js
            platformHealthService.js

        admin/
            adminService.js

        shared/
            logger.js
            configuration.js

    routes/

        customers.js

        ai.js

        agent.js

        admin.js
```

---

# Existing Modules

The following modules already exist.

## analysis.js

Role

Customer Health Engine.

Responsibilities

* Evaluate Customer Health
* Calculate Health Score
* Generate Findings
* Generate Recommendations

Status

DO NOT REWRITE.

Future modules invoke this component.

---

## agent.js

Role

AI Orchestrator.

Responsibilities

* Prompt generation
* AI execution
* Structured responses

Status

KEEP.

Prompt engineering may evolve.

Business responsibility remains unchanged.

---

## watchlist.js

Role

Customer prioritization.

Status

EXTEND.

Future versions produce operational watchlists for the BUBU Operations Center.

---

## dataStore.js

Role

Persistence abstraction.

Status

KEEP.

Additional persistence may be introduced behind this abstraction.

---

# New Modules

## monitoring/

Purpose

Manage Monitoring Programs.

Files

```text
monitoringProgramService.js
```

Responsibilities

* CRUD
* Validation
* Activation
* Deactivation
* Customer selection

---

## scheduler/

Purpose

Background execution.

Files

```text
schedulerService.js

executionHistoryService.js
```

Responsibilities

* Execute Monitoring Programs
* Trigger Customer Health Engine
* Register execution history
* Retry failures
* Prevent duplicate execution

---

## operations/

Purpose

Operational metrics.

Files

```text
operationsService.js

platformHealthService.js
```

Responsibilities

* Active evaluations
* Queue metrics
* Scheduler metrics
* Platform statistics
* Operational dashboard

---

## admin/

Purpose

Administrative orchestration.

Files

```text
adminService.js
```

Responsibilities

* Monitoring Programs
* Administrative operations
* Platform configuration
* Operational supervision

---

## shared/

Purpose

Shared infrastructure.

Files

```text
logger.js

configuration.js
```

Responsibilities

* Logging
* Configuration
* Shared utilities

---

# Routes

## Existing

```text
customers.js

ai.js

agent.js
```

Remain available.

---

## New

```text
admin.js
```

Administrative endpoints.

Example

```text
GET    /api/admin/programs

POST   /api/admin/programs

GET    /api/admin/watchlist

GET    /api/admin/activity

GET    /api/admin/platform

POST   /api/admin/run
```

---

# Frontend Structure

The current Customer Success Workspace remains unchanged.

A new administrative workspace is added.

```text
frontend/

src/

    pages/

        CustomerWorkspace/

        BubuOperations/

    components/

        monitoring/

        operations/

        watchlist/

        dashboard/

    services/

        adminApi.js

        customerApi.js
```

---

# Module Dependencies

```text
Monitoring Program

        │

        ▼

Scheduler

        │

        ▼

Customer Health Engine (analysis.js)

        │

        ▼

Customer Health Record

        │

        ▼

Watchlist

        │

        ▼

Operations Center
```

Every module depends on the existing Customer Health Engine.

No module may implement independent analytical logic.

---

# Development Rules

## Rule 1

Never duplicate Customer Health calculations.

---

## Rule 2

All evaluations pass through analysis.js.

---

## Rule 3

The Scheduler orchestrates execution.

It never performs analysis.

---

## Rule 4

Monitoring Programs define customer populations.

They never calculate Customer Health.

---

## Rule 5

The Operations Center consumes existing business intelligence.

It never generates Customer Health.

---

## Rule 6

Customer Success functionality must remain backward compatible.

---

## Rule 7

Existing APIs remain stable.

New administrative functionality is exposed through `/api/admin`.

---

# Future Evolution

The project structure supports future extensions.

Examples:

```text
predictive/

contract-intelligence/

policy-engine/

notification/

integration/
```

These modules should consume Customer Health Intelligence rather than replace the Customer Health Engine.

---

# Architecture Principle

The project is organized around one analytical core.

```text
Customer Health Engine
```

Every other module has one of three responsibilities:

* Configure evaluations.
* Execute evaluations.
* Consume evaluation results.

No additional analytical engine should be introduced into the platform.

This structure ensures a clear separation between intelligence generation, platform administration and Customer Success operations while preserving the existing MVP.
