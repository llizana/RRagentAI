# MVP Evolution

## Purpose

This document defines the evolution of the current Renewal & Retention Agent MVP.

The objective is to extend the existing implementation without replacing its current architecture.

The existing Customer Health generation capabilities remain the foundation of the platform.

The new functionality introduces autonomous monitoring through BUBU while preserving the current Customer Success experience.

---

# Current MVP

The current MVP already provides the core Customer Health capabilities.

Current workflow:

```text
Customer Selected
        │
        ▼
Customer Health Engine
        │
        ▼
Customer Health Record
        │
        ▼
Health Score
        │
        ▼
Recommendations
        │
        ▼
Customer Success Workspace
```

The current implementation already supports:

* Customer Health generation
* Health Score calculation
* AI-generated Findings
* AI-generated Recommendations
* Customer Health Timeline
* Conversational assistant
* Customer detail workspace

This functionality remains unchanged.

---

# Evolution Goal

The evolution introduces BUBU as an autonomous operational agent.

Instead of waiting for Customer Success to request customer analysis, BUBU continuously generates Customer Health Intelligence in the background.

The Customer Health Engine remains exactly the same.

Only new orchestration capabilities are introduced.

---

# Existing Components

The following components remain unchanged.

## Customer Health Engine

Responsible for:

* Customer analysis
* Health calculation
* Findings
* Recommendations
* Customer Health Record generation

No changes are required.

---

## Customer Success Workspace

The existing user workspace remains operational.

Minor UI enhancements may be introduced.

Its responsibilities remain unchanged.

---

## Customer Health Record

The business model remains unchanged.

Historical information continues to accumulate.

---

# New Components

The following capabilities are added.

---

## Monitoring Program Manager

New administrative capability.

Responsibilities:

* Create Monitoring Programs.
* Edit Monitoring Programs.
* Activate or deactivate programs.
* Configure customer populations.
* Configure evaluation frequency.

---

## Monitoring Scheduler

Background service.

Responsibilities:

* Execute Monitoring Programs.
* Schedule evaluations.
* Trigger Customer Health Engine.
* Avoid duplicate executions.
* Maintain execution history.

The Scheduler never performs analysis.

---

## BUBU Operations Center

New administrative workspace.

Responsibilities:

* Supervise Monitoring Programs.
* Monitor active evaluations.
* Review execution history.
* Observe Customer Health generation.
* Monitor platform health.

This workspace never manages customer portfolios.

---

## Watchlist Manager

New service.

Responsibilities:

* Collect customers requiring attention.
* Prioritize customers.
* Detect newly deteriorated customers.
* Detect recovered customers.
* Publish operational watchlists.

The Watchlist is generated from Customer Health.

---

## Background Processing

Customer Health generation becomes proactive.

Instead of executing only when requested by users, evaluations may occur continuously.

Manual evaluations continue to exist.

---

# Updated Architecture

```text
                         Renewal & Retention Agent

                                    │

                 ┌──────────────────┴──────────────────┐

                 │                                     │

       Customer Success                    BUBU Operations

                 │                                     │

                 │                             Monitoring Programs

                 │                                     │

                 │                             Monitoring Scheduler

                 │                                     │

                 └───────────────┬─────────────────────┘

                                 ▼

                     Customer Health Engine

                                 ▼

                     Customer Health Record

                                 ▼

                  Findings / Recommendations
```

---

# New Backend Modules

The following modules are introduced.

## monitoring-program-service

Manages Monitoring Programs.

---

## scheduler-service

Schedules background evaluations.

---

## watchlist-service

Builds prioritized customer watchlists.

---

## operations-service

Provides operational metrics.

---

## execution-history-service

Maintains execution history.

---

# Existing Backend Modules

The following modules remain unchanged.

* customer-service
* customer-health-service
* ai-service
* recommendation generation
* conversation service

Only integration points are added.

---

# API Evolution

New endpoints will be introduced.

Examples include:

```
GET  /api/admin/programs

POST /api/admin/programs

PUT  /api/admin/programs/{id}

GET  /api/admin/watchlist

GET  /api/admin/activity

GET  /api/admin/platform

POST /api/admin/run
```

Existing Customer Success APIs remain unchanged.

Backward compatibility must be preserved.

---

# Frontend Evolution

The existing Customer Success interface remains intact.

A new administrative workspace is introduced.

The application evolves from one workspace into two independent workspaces.

```
Renewal & Retention Agent

├── Customer Success Workspace
│
└── BUBU Operations Center
```

Both workspaces consume the same backend.

---

# Migration Principles

The evolution must preserve the existing MVP.

The following principles apply:

* Existing functionality must continue to work.
* Existing APIs should remain compatible whenever possible.
* Customer Health Engine must not be rewritten.
* Customer Health Record remains the central business entity.
* Customer Success workflows remain unchanged.
* New functionality must extend existing services rather than replacing them.

---

# Implementation Strategy

The implementation should follow incremental phases.

## Phase 1

Introduce Monitoring Programs.

---

## Phase 2

Introduce Monitoring Scheduler.

---

## Phase 3

Introduce Watchlist generation.

---

## Phase 4

Build the BUBU Operations Center.

---

## Phase 5

Integrate both workspaces into a single platform.

---

# Architectural Principle

The evolution of the MVP is additive rather than disruptive.

The existing Customer Health Engine is the foundation of the platform.

All new capabilities must extend this foundation instead of replacing it.

The objective is to transform the current Renewal & Retention Agent into an autonomous Customer Health Intelligence Platform while preserving the existing Customer Success experience.
