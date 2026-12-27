
# TrustResolve-X
### AI-Powered Multi-Agent Dispute Investigation & Evidence Intelligence System

TrustResolve-X is an AI-powered dispute investigation platform designed to analyze promotional offer claims, validate supporting evidence, identify inconsistencies, and generate transparent investigation outcomes.

Built for GDG Peshawar BuildSprint 2026 — Category 3: AI Agents for Trust and Support.

## Live Demo

**Application: https://trustresolve-x-h52k6h4q7q-el.a.run.app

**Development Reference: https://ai.studio/apps/fdd18d01-1fe7-4205-bf72-8ba0d123cbdc

## 🎯 Problem

Promotional offer disputes can involve missing invoices, conflicting transaction records, duplicate claims, and incomplete evidence. Manual investigation can be time-consuming and inconsistent.

TrustResolve-X aims to make this process more structured, explainable, and evidence-driven.

## 🤖 Multi-Agent Architecture

The platform coordinates seven specialized agents:

1. Complaint Analysis Agent
2. Evidence Collection Agent
3. Offer Verification Agent
4. Contradiction Detection Agent
5. Fraud Pattern Detection Agent
6. Decision Intelligence Agent
7. Human Review Agent

## Key Features

- Multi-agent dispute investigation
- Evidence validation and analysis
- Duplicate and suspicious-pattern detection
- Contradiction identification
- Explainable investigation outcomes
- Human review workflow
- Household fairness guardrails

## Investigation Outcomes

- Claim Supported
- Claim Rejected
- Human Review Required

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript |
| Backend | Node.js, Express |
| AI | Google Gemini |
| Verification | JavaScript rules |
| Data | Synthetic JSON datasets |
| Deployment | Google Cloud Run |

##  Validation

The production frontend build completed successfully.

Manual investigation scenarios have included supported claims, duplicate-invoice detection, and household fairness checks.

These are prototype-level checks, not an independently validated production test suite.

##  Repository Structure

- `src/` — Frontend application
- `server/` — Backend and agent logic
- `data/` — Synthetic investigation data

##  Limitations

This competition prototype uses synthetic data. Banking, payment processor, and merchant ERP integrations are simulated rather than connected to live external systems.

Investigation outcomes are decision-support results and should not replace qualified human review.

##  Security

Do not commit API keys, credentials, or real customer financial information.

##  Project

Project: TrustResolve-X  
Competition:GDG Peshawar BuildSprint 2026  
Category:AI Agents for Trust and Support
