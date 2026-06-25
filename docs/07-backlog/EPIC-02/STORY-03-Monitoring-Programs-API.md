# STORY-03 — Monitoring Programs API

## Epic

EPIC-02 — Monitoring Programs

---

# Objective

Expose REST endpoints to manage Monitoring Programs.

This API will be consumed by the BUBU Operations Center.

---

# Scope

Implement CRUD endpoints.

---

# Endpoints

```http
GET    /api/admin/programs

GET    /api/admin/programs/:id

POST   /api/admin/programs

PUT    /api/admin/programs/:id

DELETE /api/admin/programs/:id
```

---

# Technical Tasks

Create:

```text
backend/src/routes/programs.js

backend/src/lib/monitoring/programService.js
```

---

# Acceptance Criteria

* CRUD endpoints work.
* Validation errors return HTTP 400.
* Existing APIs remain unchanged.

---

# Definition of Done

The Monitoring Programs API is fully operational.
