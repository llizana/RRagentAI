# EPIC-09 — Platform Configuration

## Objective

Provide centralized administration of the Renewal & Retention Agent configuration.

Configuration defines how BUBU operates but never contains business intelligence.

---

# Business Value

Platform administrators require a single location to configure operational behavior without modifying application code.

---

# Scope

The Configuration workspace includes:

* AI Providers
* Monitoring Defaults
* Scheduler Settings
* Platform Parameters
* Feature Flags
* Logging Levels

---

# User Story

**As a**

Platform Administrator

**I want**

to configure BUBU

**So that**

the platform behaves according to operational requirements.

---

# Configuration Categories

## AI Providers

* OpenAI
* GEAI
* DeepSeek

Active provider

Default model

Temperature

Timeout

---

## Scheduler

Execution interval

Maximum concurrent jobs

Retry policy

Execution timeout

---

## Monitoring

Default evaluation frequency

Maximum customers per execution

Default priorities

---

## Logging

Log level

Retention period

Audit settings

---

# Backend

Create:

```text
backend/src/lib/configuration/

configurationService.js
```

Responsibilities:

* Read configuration
* Update configuration
* Validate settings
* Persist configuration

---

# APIs

```http
GET /api/admin/configuration

PUT /api/admin/configuration

GET /api/admin/providers

PUT /api/admin/providers
```

---

# Frontend

New page:

Platform Configuration

Sections:

* AI
* Scheduler
* Monitoring
* Logging
* Platform

---

# Acceptance Criteria

* Configuration is editable.
* Changes are validated.
* Configuration persists.
* Existing functionality remains operational.

---

# Definition of Done

Administrators can configure BUBU without changing source code.
