# AI Development Prompts

## Purpose

This directory contains standardized prompts for AI coding assistants.

These prompts complement the Software Design Documents (SDD).

The SDD explains **what the system is**.

The prompts explain **how AI assistants should work with the system**.

---

# Objective

The goal of these prompts is to ensure that every implementation remains consistent with the architecture of the Renewal & Retention Agent.

Every prompt assumes that the AI assistant has already read:

* 01-product
* 02-domain
* 03-architecture
* 05-development

The prompts should never replace the SDD.

They extend it.

---

# Prompt Library

This directory contains reusable prompts for common development tasks.

Current prompts include:

* Feature Development
* Bug Fix
* Backend Development
* Frontend Development
* Refactoring
* Code Review
* Architecture Review

Each prompt has a specific purpose.

---

# General Rules

Every prompt assumes:

* The Customer Health Engine already exists.
* Existing functionality must be preserved.
* Customer Success Workspace must remain operational.
* The project evolves incrementally.
* Architecture has priority over implementation convenience.

---

# Prompt Usage

Developers should provide the relevant prompt together with the Software Design Documents.

Example:

```
Read:

docs/01-product
docs/02-domain
docs/03-architecture
docs/05-development

Then execute:

docs/06-prompts/backend-development.md
```

This approach ensures consistent implementations across different AI coding assistants.

---

# Design Principle

The prompts define **how AI should work**.

The SDD defines **what AI should build**.

Both are required for consistent software evolution.
