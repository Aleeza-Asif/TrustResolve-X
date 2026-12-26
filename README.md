# TrustResolve X

### AI-Powered Multi-Agent Dispute Investigation & Evidence Intelligence System

TrustResolve X investigates promotional offer disputes using multiple evidence sources. It combines specialized AI agents with deterministic verification to identify inconsistencies, suspicious patterns, and evidence-based outcomes.

## Problem Statement

Promotional offer disputes often involve incomplete records, conflicting transaction information, missing merchant invoices, and repeated claims. Manual investigation can be slow and inconsistent.

TrustResolve X addresses these challenges through coordinated investigation, evidence validation, and transparent human review.

## Key Features

- Multi-Agent Investigation
- Evidence Intelligence
- Fraud Pattern Detection
- Shared-Household Fairness Guardrails
- Human Review
- Explainable Decisions
- Adaptive Investigation

## Investigation Outcomes

1. Claim Supported
2. Claim Rejected
3. Human Review Required

## Technology Stack

- Frontend: React and TypeScript
- Backend: Node.js and Express
- AI Reasoning: Gemini
- Verification: JavaScript rules
- Data: Synthetic JSON datasets
- Deployment Target: Google Cloud Run

## Testing

The application includes a 34-case synthetic test suite covering valid and invalid claims, missing evidence, conflicting records, reused invoices, repeated claims, household fairness, and human review.

The application reports 34/34 passing tests. These results should be independently verified before production use.

## Demo

[Open TrustResolve X in Google AI Studio](https://ai.studio/apps/fdd18d01-1fe7-4205-bf72-8ba0d123cbdc)

## Repository Structure

- `src/` — Frontend application
- `server/` — Backend agents and data handling
- `data/` — Synthetic investigation data

## Important Limitations

This competition prototype uses synthetic datasets. External banking, payment processor, and merchant ERP integrations are simulated, not live integrations.

## Privacy and Security

Never commit API keys, credentials, or real customer financial information.

## Project Purpose

Built for GDG Peshawar BuildSprint 2026, Category 3: AI Agents for Trust and Support.
