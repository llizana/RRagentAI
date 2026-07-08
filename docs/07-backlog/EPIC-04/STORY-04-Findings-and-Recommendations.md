STORY-04 — Findings and Recommendations
Epic

EPIC-04 — Customer Health Intelligence

Objective

Generate actionable Customer Health Intelligence from every completed Customer Health evaluation.

The objective is to transform operational data into business insights that Customer Success can immediately use.

This story extends the existing AI Agent responsible for generating findings and recommendations.

Business Context

A Customer Health Score indicates the current condition of a customer.

Customer Success requires more than a score.

They need to understand:

Why customer health changed.
Which business domains are responsible.
Which risks require immediate attention.
Which policies are affected.
What actions should be taken.

Findings and Recommendations provide this business intelligence.

Scope

Implement:

Findings generation
Root Cause Analysis
Policy Evaluation
Recommendation generation
Risk Summary

Reuse the existing AI Agent.

Do not implement:

Watchlist
Customer Lifecycle
Chat
Customer Assignment
User Story

As BUBU

I want

to explain Customer Health changes

So that

Customer Success receives actionable intelligence instead of raw operational data.

Intelligence Inputs

The AI Agent shall consume:

Customer Health Record
Previous Customer Health Record
Health Changes
Customer Timeline
Contract
Policies
Business Signals

Reuse the existing prompt architecture.

Intelligence Outputs

Each evaluation produces:

Root Cause Analysis

Explain the primary reasons behind the customer's current health condition.

Risk Summary

Identify the most important business risks.

Examples:

Billing deterioration
Consumption decline
Contract renewal risk
SLA violations
Policy Evaluation

Identify business policy violations.

Reference the applicable policy whenever possible.

Recommendations

Generate prioritized recommendations.

Each recommendation should include:

Title
Description
Business Priority
Expected Business Impact
Executive Summary

Generate a concise explanation suitable for Customer Success.

The summary should explain:

Current health
What changed
Why it changed
What should happen next
Evaluation Flow
Customer Health Record

↓

Health Change Detection

↓

Customer Timeline

↓

AI Agent

↓

Findings

↓

Recommendations

↓

Persist Intelligence
Technical Tasks

Reuse:

backend/src/lib/

agent.js

Do not create another AI orchestration component.

Extend the existing implementation.

Persist generated intelligence using the existing structure.

Persistence

Reuse:

backend/data/findings/

Each customer maintains the latest generated findings.

Historical Timeline remains the source of historical evaluations.

Findings represent the latest business interpretation.

Backend Impact

Extend the existing AI Agent.

Reuse:

analysis.js
customer-health-history
findings
contracts
policies

The AI Agent becomes the final stage of the Customer Health Engine.

Frontend Impact

No structural UI changes.

Reuse the existing Customer Detail page.

Update existing sections to display:

Executive Summary
Root Cause
Recommendations
Policy Violations
Risk Summary
Acceptance Criteria
Findings are generated after every Customer Health evaluation.
Root Cause Analysis is available.
Recommendations are prioritized.
Policy evaluation is included.
Findings are persisted.
Existing chat continues working.
Out of Scope

Do not implement:

Watchlist
Customer Lifecycle
Notifications
Case Assignment
Workflow Automation
Deliverables
AI-generated Findings
Root Cause Analysis
Risk Summary
Policy Evaluation
Recommendations
Executive Summary
Definition of Done

The Customer Health Engine produces complete business intelligence for every evaluated customer.

Customer Success can understand customer health without manually investigating operational data.

Notes for AI Coding Assistants

Reuse the existing AI architecture.

Do not replace agent.js.

The existing AI prompt should be extended to incorporate:

Health Changes
Customer Timeline
Contracts
Policies

Recommendations must always be based on Customer Health Intelligence.

The AI Agent explains existing intelligence.

It does not calculate Customer Health.