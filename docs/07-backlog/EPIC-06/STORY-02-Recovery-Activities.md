# STORY-02 — Recovery Activities

## Epic

EPIC-06 — Customer Recovery Workspace

---

# Objective

Implement Recovery Activities within the Customer Recovery Workspace.

Recovery Activities represent the operational work performed by Customer Success after BUBU has assigned a customer for recovery.

Recovery Activities never modify Customer Health.

They document and track the actions performed by Customer Success.

---

# Business Context

Once a customer has been assigned, Customer Success begins executing recovery actions.

Examples include:

* Contacting the customer
* Scheduling executive meetings
* Reviewing billing issues
* Coordinating technical support
* Negotiating contract renewals
* Following up on action items

The platform must preserve a complete history of these operational activities.

---

# Scope

Implement:

* Recovery Activity model
* Activity registration
* Activity history
* Activity notes
* Activity categorization

Reuse:

* Customer Recovery Workspace
* Customer Health Timeline
* Assignment Service

Do not implement:

* Follow-up scheduling
* Recovery validation
* Notifications
* Workflow automation

---

# User Story

**As a**

Customer Success Executive

**I want**

to record every recovery activity

**So that**

the recovery process is documented and visible to the entire team.

---

# Recovery Activity

Each Recovery Activity contains:

* Activity ID
* Customer ID
* Activity Type
* Title
* Description
* Created By
* Created Date
* Related Recommendation (optional)
* Status

---

# Activity Types

Supported values:

* Customer Call
* Executive Meeting
* Email
* Billing Review
* Technical Investigation
* Contract Discussion
* Internal Follow-up
* Other

---

# Activity Status

Supported values:

* Planned
* In Progress
* Completed
* Cancelled

Activity Status reflects operational execution only.

It never changes Customer Health.

---

# Activity Flow

```text
Customer Assigned

↓

Recovery Workspace

↓

Recovery Activity

↓

Activity History

↓

Customer Timeline
```

---

# Technical Tasks

Create:

```text
backend/src/lib/recovery/

activityService.js
```

Persist activities in:

```text
backend/data/

recovery-activities.json
```

Responsibilities:

* Create activity
* Update activity
* Retrieve activities
* Maintain activity history

---

# API Endpoints

Implement:

```http
GET    /api/recovery/:customerId/activities

POST   /api/recovery/:customerId/activities

PUT    /api/recovery/activities/:activityId

DELETE /api/recovery/activities/:activityId
```

---

# Frontend Impact

Enhance the existing Customer Recovery Workspace.

Add a new section:

**Recovery Activities**

Display:

* Activity Timeline
* Activity Form
* Activity History

Allow:

* Add Activity
* Edit Activity
* View Activity History

---

# Backend Impact

Create:

```text
backend/src/lib/recovery/

activityService.js
```

Create:

```text
backend/src/routes/

recovery.js
```

Reuse existing JSON persistence strategy.

---

# Acceptance Criteria

* Recovery Activities can be created.
* Activities can be edited.
* Activities are persisted.
* Activity history is displayed.
* Customer Health remains unchanged.

---

# Out of Scope

Do not implement:

* Follow-up scheduling
* Recovery validation
* Notifications
* Escalations
* SLA management

---

# Deliverables

* Recovery Activity Service
* Recovery Activity API
* Activity Timeline
* Activity History

---

# Definition of Done

Customer Success can document every recovery action performed during the customer recovery process.

The Recovery Workspace provides a complete operational history independent of Customer Health Intelligence.

---

# Notes for AI Coding Assistants

Recovery Activities are operational records.

They never modify Customer Health.

They complement Customer Health Intelligence by documenting the human actions taken after BUBU has generated recommendations.

Reuse the existing Customer Recovery Workspace.

Do not create a separate recovery application.
