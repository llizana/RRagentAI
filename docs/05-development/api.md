# API Specification

## Purpose

This document defines the public API of the Renewal & Retention Agent.

The API exposes Customer Health Intelligence to two independent consumers:

* Customer Success Workspace
* BUBU Operations Center

The API does not expose internal implementation details.

---

# API Principles

The API follows these principles.

* RESTful
* Stateless
* JSON-based
* Versionable
* Backward compatible

The API is organized around business capabilities rather than technical implementation.

---

# API Namespaces

The platform exposes three API groups.

```text
/api/customers

/api/ai

/api/admin
```

Each namespace has a single responsibility.

---

# Customer APIs

These endpoints support the Customer Success Workspace.

---

## Get Customers

```http
GET /api/customers
```

Returns:

* Customer list
* Current Health Status
* Health Score
* Priority
* Portfolio Assignment

---

## Get Customer

```http
GET /api/customers/{customerId}
```

Returns:

* Customer Profile
* Customer Health Record
* Timeline
* Recommendations
* Findings

---

## Get Customer Analysis

```http
GET /api/customers/{customerId}/analysis
```

Returns:

* Latest Findings
* AI Analysis
* Evidence
* Recommendations

---

# AI APIs

These endpoints expose the conversational assistant.

---

## Chat

```http
POST /api/ai/chat
```

Request

```json
{
  "customerId": "ABC-001",
  "message": "Why is this customer at risk?"
}
```

Response

```json
{
  "answer": "...",
  "references": []
}
```

The AI Assistant explains Customer Health.

It never creates Customer Health.

---

# Administrative APIs

These endpoints support the BUBU Operations Center.

---

## Monitoring Programs

### List Programs

```http
GET /api/admin/programs
```

---

### Create Program

```http
POST /api/admin/programs
```

---

### Update Program

```http
PUT /api/admin/programs/{id}
```

---

### Delete Program

```http
DELETE /api/admin/programs/{id}
```

---

### Enable Program

```http
POST /api/admin/programs/{id}/enable
```

---

### Disable Program

```http
POST /api/admin/programs/{id}/disable
```

---

# Monitoring

## Active Monitoring

```http
GET /api/admin/monitoring
```

Returns:

* Active Programs
* Customers being evaluated
* Current executions

---

# Watchlist

## Current Watchlist

```http
GET /api/admin/watchlist
```

Returns:

* Prioritized customers
* Health Status
* Health Score
* Deterioration Reason
* Recommendation Count

---

# Platform Activity

```http
GET /api/admin/activity
```

Returns:

* Executions
* Evaluations
* Customer Health updates
* Generated recommendations

---

# Platform Health

```http
GET /api/admin/platform
```

Returns:

* Scheduler status
* AI provider status
* Queue status
* Engine status
* Performance metrics

---

# Execute Monitoring Program

```http
POST /api/admin/programs/{id}/run
```

Executes one Monitoring Program immediately.

Used for testing.

---

# Customer Health Refresh

```http
POST /api/admin/customers/{customerId}/refresh
```

Forces a Customer Health evaluation.

Uses the existing Customer Health Engine.

---

# Response Format

Successful responses follow:

```json
{
  "success": true,
  "data": {}
}
```

---

Errors follow:

```json
{
  "success": false,
  "error": {
    "code": "PROGRAM_NOT_FOUND",
    "message": "Monitoring Program not found."
  }
}
```

---

# Security

Customer Success users only access Customer APIs.

Administrators may access:

* Customer APIs
* Administrative APIs

Permissions are enforced by the backend.

---

# Backward Compatibility

The following APIs must remain compatible.

```text
GET /api/customers

GET /api/customers/{id}

GET /api/customers/{id}/analysis

POST /api/ai/chat
```

The MVP evolution extends the API.

It never breaks existing clients.

---

# Design Principles

The API exposes business capabilities.

It does not expose internal implementation details.

Customer Health remains the central business entity.

Every API either:

* Retrieves Customer Health,
* Explains Customer Health,
* Configures Customer Health generation,
* Or supervises Customer Health generation.
