# AI Development Guide

## Overview

This directory defines the official AI-assisted software development methodology for the BUBU (Business Unified Behavior Understanding) platform.

These documents establish how AI coding assistants (Codex, Claude Code, Cursor, Gemini CLI or future assistants) must collaborate during software development.

The objective is to ensure that every implementation remains consistent with the project's architecture, documentation and engineering standards.

These documents are considered part of the project architecture.

---

# Purpose

The goal of this directory is to provide a repeatable and predictable development process where AI acts as a software engineer rather than an autonomous code generator.

Every implementation must:

* Respect the Software Design Documents (SDD)
* Respect the Domain Model
* Respect the Architecture
* Reuse existing implementations
* Avoid duplicated business logic
* Maintain architectural consistency

---

# AI Development Principles

AI must operate under the following principles.

## Documentation First

Documentation is the primary source of truth.

Implementation follows documentation.

Documentation never follows implementation.

---

## Architecture First

Architecture decisions always have higher priority than implementation convenience.

If implementation conflicts with architecture, architecture wins.

---

## Reuse Before Create

Before creating any component, search for an existing implementation.

If a component already exists:

* Extend it.
* Improve it.
* Refactor it if necessary.

Do not duplicate it.

---

## Incremental Development

Large implementations should be divided into small, reviewable increments.

Avoid large, monolithic commits.

---

## Human Approval

Major architectural decisions require human approval before implementation.

AI should explain proposed changes before modifying the codebase.

---

# Directory Structure

```text
06-ai-development/

README.md

01-master-implementation-prompt.md

02-story-implementation.md

03-architecture-guardrails.md

04-code-review.md

05-bug-fix.md

06-development-workflow.md

07-git-workflow.md

08-definition-of-done.md

09-ai-coding-rules.md
```

Each document has a specific responsibility.

---

# Document Responsibilities

## README

Introduces the AI development methodology.

---

## Master Implementation Prompt

Defines the permanent identity and behavior of the AI software engineer.

---

## Story Implementation

Defines how a User Story is analyzed and implemented.

---

## Architecture Guardrails

Protects architectural consistency.

Prevents duplicated implementations.

---

## Code Review

Defines how AI performs implementation reviews.

---

## Bug Fix

Defines how AI analyzes and resolves defects.

---

## Development Workflow

Defines the complete software development lifecycle.

---

## Git Workflow

Defines branching, commits and pull request conventions.

---

## Definition of Done

Defines when an implementation is considered complete.

---

## AI Coding Rules

Defines mandatory coding rules for AI assistants.

---

# Development Process

Every implementation follows the same lifecycle.

```text
Select Story

↓

Read Documentation

↓

Analyze Existing Code

↓

Implementation Plan

↓

Architecture Review

↓

Approval

↓

Implementation

↓

Self Review

↓

Documentation Update

↓

Commit

↓

Next Story
```

No step should be skipped.

---

# Project Documentation Hierarchy

When conflicts exist, follow this order of precedence.

1. Vision
2. Domain
3. Architecture
4. Development Standards
5. AI Development
6. Backlog Stories
7. Source Code

The higher level always overrides the lower level.

---

# AI Responsibilities

AI is responsible for:

* Reading documentation
* Respecting architecture
* Producing maintainable code
* Identifying reusable components
* Explaining architectural decisions
* Updating documentation when required

AI is not responsible for changing project direction.

Strategic decisions remain under human control.

---

# Expected Outcome

Following this methodology ensures:

* Consistent architecture
* Maintainable code
* Minimal duplication
* Predictable implementations
* Faster onboarding
* Better collaboration between humans and AI

---

# Continuous Improvement

This methodology is a living artifact.

As the platform evolves, these documents should evolve as well.

Changes should improve consistency, maintainability and software quality without compromising the architectural principles of the project.
