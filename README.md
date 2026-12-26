# TrustResolve X
### AI-Powered Multi-Agent Dispute Investigation & Evidence Intelligence System

TrustResolve X is an AI-powered dispute investigation platform designed to investigate promotional offer disputes using multiple independent evidence sources. It coordinates specialized AI agents with deterministic verification to identify inconsistencies, detect suspicious patterns, and recommend evidence-based outcomes.

## Problem Statement

Promotional offer disputes often involve incomplete records, conflicting transaction information, missing merchant invoices, and repeated claims. Manual investigation can be slow and inconsistent.

TrustResolve X addresses this problem through coordinated multi-agent investigation, evidence validation, and transparent human review.

## Key Features

- **Multi-Agent Investigation:** Specialized agents analyze complaints, evidence, offer eligibility, contradictions, and suspicious patterns.
- **Evidence Intelligence:** Cross-checks transaction records, merchant bills, offer terms, customer messages, and previous cases.
- **Fraud Pattern Detection:** Identifies potentially reused invoices and repeated claims.
- **Fairness Guardrails:** Avoids treating shared household addresses or phone numbers alone as proof of fraud.
- **Human Review:** Escalates incomplete or conflicting cases for specialist decisions.
- **Explainable Decisions:** Provides evidence-based reasoning, confidence indicators, and an audit history.
- **Adaptive Investigation:** Supports re-investigation when new evidence is submitted.

## Investigation Outcomes

1. Claim Supported
2. Claim Rejected
3. Human Review Required

## Technology Stack

- Frontend: React, TypeScript
- Backend: Node.js, Express
- AI Reasoning: Gemini
- Verification: Deterministic JavaScript rules
- Data: Synthetic JSON datasets
- Deployment Target: Google Cloud Run

## Testing

The application includes a 34-case synthetic test suite covering:

- Valid and invalid promotional claims
- Missing and conflicting evidence
- Reused invoice detection
- Repeated claim patterns
- Shared-household fairness scenarios
- Cases requiring human review

The application reports 34/34 passing test cases. These are application-reported results and should be independently verified before production use.

## Demo

[Open the application in Google AI Studio](https://ai.studio/apps/fdd18d01-1fe7-4205-bf72-8ba0d123cbdc)

## Repository Structure

- `src/` — Frontend application and components
- `server/` — Backend agents and data handling
- `data/` — Synthetic investigation data
- `README.md` — Project documentation

## Important Limitations

This competition prototype uses synthetic datasets. External banking, payment processor, and merchant ERP integrations are simulated rather than live integrations. Investigation outcomes should be reviewed by a human where evidence is incomplete or conflicting.

## Privacy and Security

The project is designed for mock-data demonstrations. Never commit API keys, credentials, or real customer financial information.

## Project Purpose

Built as an AI-agent project for GDG Peshawar BuildSprint 2026, Category 3: AI Agents for Trust and Support.
