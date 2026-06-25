STORY-03 — Customer Health Timeline
Epic

EPIC-04 — Customer Health Intelligence

Objective

Implement the Customer Health Timeline.

The Timeline maintains the historical evolution of every Customer Health evaluation performed by BUBU.

It provides a chronological view of customer health and becomes the long-term memory of the Customer Health Engine.

The Timeline never recalculates Customer Health.

It stores historical intelligence.

Business Context

Customer Health is not static.

Organizations need to understand how customer health evolves over time.

The Timeline enables Customer Success to answer questions such as:

When did the customer begin to deteriorate?
Which business domain changed first?
How long has the customer been in a Critical state?
Has the customer improved recently?
How effective were previous recovery actions?
Scope

Implement:

Customer Health Timeline
Timeline Events
Timeline persistence
Chronological ordering
Historical retrieval

Do not implement:

Findings
Recommendations
Watchlist
Customer Lifecycle
User Story

As BUBU

I want

to maintain the complete history of Customer Health evaluations

So that

Customer Success can understand the evolution of every customer.

Timeline Model

Each Customer Health evaluation creates a new Timeline Event.

Timeline Events are immutable.

Historical records are never modified.

Timeline Event

Each event shall contain:

Event ID
Customer ID
Evaluation Timestamp
Health Score
Health Status
Health Trend
Domain Health
Detected Changes
Evaluation Source
Timeline Rules

Rule 1

Every Customer Health evaluation generates exactly one Timeline Event.

Rule 2

Timeline Events are append-only.

Existing events are never modified.

Rule 3

Events are ordered chronologically.

Newest events appear first in the UI.

Rule 4

The Timeline represents historical intelligence.

It never performs Customer Health calculations.

Evaluation Flow
Customer Health Evaluation

↓

Health Change Detection

↓

Timeline Event Created

↓

Customer Timeline Updated
Technical Tasks

Create:

backend/src/lib/health/

timelineService.js

Responsibilities:

Append Timeline Event
Retrieve Timeline
Retrieve latest evaluation
Retrieve previous evaluation

Reuse existing persistence mechanisms.

Persistence

Store Timeline data in:

backend/data/customer-health-history/

Each customer maintains an independent health history.

Future implementations may migrate to a database.

Backend Impact

Extend the existing Customer Health Engine.

After every successful evaluation:

Create Timeline Event.
Persist Timeline Event.
Update Customer Health History.

Do not modify previous Timeline Events.

Frontend Impact

No new screens are introduced.

The existing Customer Timeline view should consume the new Timeline model.

Future enhancements may include filtering and visualization.

Acceptance Criteria
Every evaluation creates a Timeline Event.
Timeline Events are persisted.
Events remain immutable.
Timeline is returned in chronological order.
Existing Customer Success screens continue working.
Out of Scope

Do not implement:

Findings
Recommendations
Customer Lifecycle
Watchlist
Charts
Predictive analytics
Deliverables
Timeline Service
Timeline Event model
Timeline persistence
Timeline retrieval
Definition of Done

The platform maintains a complete and immutable history of Customer Health evaluations for every customer.

The Timeline becomes the historical memory of the Customer Health Engine.

Notes for AI Coding Assistants

The Customer Health Timeline is a historical record.

It never recalculates Customer Health.

It stores the outcome of Customer Health evaluations.

Do not overwrite historical events.

Every new evaluation appends a new Timeline Event.

The Timeline should reuse the existing Customer Health History files already present in the project.