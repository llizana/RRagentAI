STORY-02 — Priority Engine
Epic

EPIC-05 — Operational Work Queue

Objective

Implement the Priority Engine responsible for ranking customers within the Operational Work Queue.

The Priority Engine transforms Customer Health Intelligence into an ordered work queue for Customer Success.

It never evaluates customer health.

It prioritizes existing Customer Health Intelligence.

Business Context

Customer Success teams have limited capacity.

If one hundred customers require attention, the platform must determine which customers should be addressed first.

The Priority Engine provides this prioritization.

Scope

Implement:

Priority calculation
Queue ordering
Priority levels
Queue refresh

Reuse:

Customer Health Intelligence
Recommendations
Customer Profile

Do not implement:

Customer Health Evaluation
Recommendations
Assignment
Customer Lifecycle
User Story

As BUBU

I want

to prioritize customers requiring attention

So that

Customer Success always works on the highest business value opportunities first.

Priority Factors

The MVP calculates priority using the following information:

Health Status
Health Trend
Contract Renewal Window
Customer Tier
Revenue Impact
Recommendation Severity

Future versions may introduce additional prioritization rules.

Priority Levels

Supported values:

Critical
High
Medium
Low

Priority represents operational urgency.

It never modifies Customer Health.

Priority Flow
Customer Health Intelligence

↓

Priority Engine

↓

Priority Score

↓

Operational Work Queue
Priority Rules (MVP)

Example rules:

Critical
Customer Health = Critical
Renewal within 30 days
High
Customer Health = Critical
Renewal within 90 days
Medium
Customer Health = Warning
Low
Customer Health = Stable

These rules should remain configurable in future versions.

Technical Tasks

Create:

backend/src/lib/workqueue/

priorityEngine.js

Responsibilities:

Calculate Priority
Rank Queue
Sort Queue
Refresh Queue Order
Backend Impact

Create:

backend/src/lib/workqueue/

priorityEngine.js

Integrate with:

queueService.js
Frontend Impact

None.

The Queue UI will consume prioritized entries in Story 4.

Acceptance Criteria
Every queue entry receives a Priority.
Queue is automatically sorted.
Critical customers appear first.
Existing Customer Health logic remains unchanged.
Out of Scope

Do not implement:

Assignment
Queue UI
Notifications
SLA management
Escalation rules
Deliverables
Priority Engine
Queue ordering
Priority calculation
Queue ranking
Definition of Done

The Operational Work Queue always presents customers ordered by business priority.

Customer Success no longer decides who to review first.

BUBU makes that decision.

Notes for AI Coding Assistants

The Priority Engine is not part of the Customer Health Engine.

Customer Health determines customer condition.

The Priority Engine determines operational priority.

Keep both responsibilities independent.