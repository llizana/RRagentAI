# Backend Evolution

## Purpose

This document defines how the existing backend of the Renewal & Retention Agent must evolve.

The objective is to extend the current MVP without replacing or rewriting the existing implementation.

The current Customer Health Engine is considered stable and becomes the analytical foundation of the platform.

All new capabilities must integrate with the existing architecture.

---

# Current Backend

The backend already provides the core Customer Health Intelligence capabilities.

Current responsibilities include:

* Customer Health generation
* Health Score calculation
* Findings generation
* Recommendation generation
* Customer Health persistence
* AI conversational interface
* Customer portfolio APIs

These capabilities remain the foundation of the platform.

---

# Existing Project Structure

Current backend structure:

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

    routes/
        customers.js
        ai.js
        agent.js
```

This structure should be preserved.

Future development extends this structure.

It should not replace it.

---

# Existing Components

## analysis.js

Responsibilities

* Customer Health evaluation
* Health Score calculation
* Signal interpretation

Status

KEEP

This module becomes the Customer Health Engine.

It should continue being the only analytical component.

---

## agent.js

Responsibilities

* AI orchestration
* Prompt execution
* Structured analysis

Status

KEEP

Future versions may enrich prompts but should preserve the existing responsibility.

---

## watchlist.js

Responsibilities

* Customer prioritization

Status

EXTEND

Future versions should generate operational watchlists for the BUBU Operations Center.

---

## dataStore.js

Responsibilities

* Read customer data
* Persist findings
* Read contracts
* Read policies

Status

KEEP

Future versions may introduce additional persistence layers without changing the public interface.

---

# Existing Routes

## customers.js

Status

KEEP

May expose additional Customer Health information.

---

## ai.js

Status

KEEP

Continues providing conversational access to Customer Health Intelligence.

The chat never becomes the analytical engine.

---

## agent.js

Status

EXTEND

Future administrative operations may be incorporated here or moved into dedicated administrative routes.

---

# New Backend Modules

The following modules must be introduced.

---

## monitoring/

Purpose

Manage Monitoring Programs.

Responsibilities

* Create Monitoring Programs
* Update Monitoring Programs
* Activate programs
* Deactivate programs
* Validate configurations

---

## scheduler/

Purpose

Execute Monitoring Programs automatically.

Responsibilities

* Schedule evaluations
* Execute jobs
* Prevent duplicate execution
* Maintain execution history

The scheduler never performs customer analysis.

It invokes the Customer Health Engine.

---

## operations/

Purpose

Provide operational visibility.

Responsibilities

* Platform activity
* Evaluation statistics
* Monitoring metrics
* System status

Consumed by the BUBU Operations Center.

---

## admin/

Purpose

Administrative APIs.

Responsibilities

* Monitoring Programs
* Platform status
* Watchlists
* Scheduler operations

These APIs are independent from Customer Success APIs.

---

# Existing Customer Health Engine

The Customer Health Engine must remain unchanged.

Current execution flow:

```text
Customer
      │
      ▼
analysis.js
      │
      ▼
Health Score
      │
      ▼
Findings
      │
      ▼
Recommendations
      │
      ▼
Customer Health Record
```

Future capabilities must reuse this flow.

---

# New Execution Flow

```text
Monitoring Program
        │
        ▼
Scheduler
        │
        ▼
Customer Health Engine
        │
        ▼
Customer Health Record
        │
        ▼
Watchlist
        │
        ▼
BUBU Operations Center
```

Manual execution continues to exist.

```text
Customer Success

        │

        ▼

Customer Selected

        │

        ▼

Customer Health Engine
```

Both execution paths use the same engine.

---

# Administrative API

The backend introduces a new API namespace.

```text
/api/admin
```

Typical endpoints include:

```text
GET    /api/admin/programs

POST   /api/admin/programs

PUT    /api/admin/programs/{id}

DELETE /api/admin/programs/{id}

GET    /api/admin/watchlist

GET    /api/admin/activity

GET    /api/admin/platform

POST   /api/admin/run
```

The existing Customer Success APIs remain unchanged.

---

# Design Constraints

The following constraints are mandatory.

## Constraint 1

Never duplicate Customer Health logic.

---

## Constraint 2

Never bypass analysis.js.

---

## Constraint 3

Never calculate Customer Health from the frontend.

---

## Constraint 4

The Scheduler invokes the existing Customer Health Engine.

---

## Constraint 5

The BUBU Operations Center consumes existing backend services.

It never contains business logic.

---

## Constraint 6

Customer Success functionality must remain fully operational throughout the evolution.

---

# Migration Strategy

Implementation should be incremental.

Step 1

Introduce Monitoring Programs.

Step 2

Introduce Scheduler.

Step 3

Automate Customer Health generation.

Step 4

Extend Watchlist generation.

Step 5

Expose Administrative APIs.

Step 6

Implement the BUBU Operations Center.

No phase should require rewriting the existing Customer Health Engine.

---

# Architecture Principle

The backend evolves by extension rather than replacement.

The existing Customer Health Engine remains the analytical core of the platform.

Every new component must orchestrate, reuse or consume the existing engine.

No new analytical engines should be introduced.

The objective is to transform the current MVP into an autonomous Customer Health Intelligence Platform while preserving all existing Customer Success capabilities.
