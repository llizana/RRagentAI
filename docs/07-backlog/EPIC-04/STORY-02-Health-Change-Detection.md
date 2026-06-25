# STORY-02 — Health Change Detection

## Epic

EPIC-04 — Customer Health Intelligence

---

# Objective

Implement the Health Change Detection process.

After every Customer Health Evaluation, BUBU must compare the current Customer Health Record with the previous evaluation and identify meaningful changes.

The objective is to understand how customer health evolves over time.

---

# Business Context

A Customer Health Score by itself has limited value.

The real business value comes from understanding what changed between evaluations.

Customer Success needs answers such as:

* Has customer health improved?
* Has customer health deteriorated?
* Which business domain changed?
* What new risks appeared?
* What risks were resolved?

Health Change Detection provides these answers.

---

# Scope

Implement:

* Previous Health comparison
* Change detection
* Domain comparison
* Health trend calculation
* Change classification

Do not implement:

* Timeline
* Findings
* Recommendations
* Watchlist

---

# User Story

**As BUBU**

I want

to compare the latest Customer Health evaluation with the previous evaluation

So that

I can identify meaningful changes in customer health.

---

# Change Detection

After every evaluation the system shall compare:

* Overall Health Score
* Domain Health
* Customer Status
* Business Signals

The comparison generates a Health Change summary.

---

# Types of Changes

The MVP supports the following change types.

## Health Improved

Customer Health Score increased.

---

## Health Deteriorated

Customer Health Score decreased.

---

## Domain Improved

One or more business domains improved.

Examples:

* Billing
* Consumption
* Support
* Renewal

---

## Domain Deteriorated

One or more business domains deteriorated.

---

## No Significant Change

Customer Health remains operationally stable.

---

# Health Trend

The system shall calculate:

* Improving
* Stable
* Deteriorating

This trend becomes part of the Customer Health Record.

---

# Evaluation Flow

```text
Previous Customer Health

            │

            ▼

Current Customer Health

            │

            ▼

Compare

            │

            ▼

Detect Changes

            │

            ▼

Health Trend
```

---

# Technical Tasks

Extend the existing Customer Health Engine.

Reuse:

```text
backend/src/lib/

analysis.js
```

Create supporting service if required:

```text
backend/src/lib/health/

healthComparisonService.js
```

The comparison service supports the engine.

It never replaces it.

---

# Backend Impact

Extend the Customer Health evaluation workflow.

Do not introduce a second analytical engine.

---

# Persistence

Store:

* Previous Health Score
* Current Health Score
* Health Trend
* Detected Changes
* Evaluation Timestamp

Historical information must remain available for future Timeline generation.

---

# Acceptance Criteria

* Every evaluation compares current and previous Customer Health.
* Health Trend is calculated.
* Health Changes are detected.
* Domain changes are identified.
* Results become part of the Customer Health Record.
* Existing functionality remains operational.

---

# Out of Scope

Do not implement:

* Timeline
* Findings
* Recommendations
* Notifications
* Watchlist

---

# Deliverables

* Health comparison logic
* Health Trend calculation
* Change Detection
* Updated Customer Health Record

---

# Definition of Done

Every Customer Health evaluation identifies what changed since the previous evaluation and classifies the customer's health trend.

---

# Notes for AI Coding Assistants

This story extends the existing Customer Health Engine.

Do not duplicate evaluation logic.

Customer Health comparison must reuse the latest and previous Customer Health Records.

Health Change Detection provides the analytical foundation for the Timeline, Findings and Recommendations implemented in subsequent stories.
