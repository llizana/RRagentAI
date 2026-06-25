# STORY-04 — Monitoring Programs UI

## Epic

EPIC-02 — Monitoring Programs

---

# Objective

Create the Monitoring Programs administration page.

Administrators can manage Monitoring Programs without editing configuration files.

---

# Scope

Implement:

* Program list
* Create Program
* Edit Program
* Delete Program
* Activate / Deactivate Program

---

# UI Components

Create:

```text
MonitoringProgramTable

MonitoringProgramForm

MonitoringProgramCard

DeleteConfirmationDialog
```

---

# Integration

Consume the existing REST API.

Do not duplicate business logic in React.

---

# Acceptance Criteria

* CRUD operations work from the UI.
* Validation messages are displayed.
* The page is responsive.

---

# Definition of Done

Administrators can fully manage Monitoring Programs from the BUBU Operations Center.
