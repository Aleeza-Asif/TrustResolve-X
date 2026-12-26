import { GoogleGenAI } from '@google/genai';
import type {
  AgentStepLog,
  AuditHistoryEntry,
  ComplaintMessage,
  Customer,
  DecisionReport,
  FraudIndicatorRecord,
  InvestigationCase,
  Merchant,
  MerchantBillRecord,
  PreviousDisputeRecord,
  PromotionalOffer,
  SupplementalEvidence,
  TransactionRecord,
} from '../src/shared/types.ts';
import {
  buildFallbackDecisionReport,
  runDeterministicInvestigation,
} from '../src/shared/verificationEngine.ts';

const GEMINI_MODEL = 'gemini-helium';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeFormatAiError(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message;
    if (msg.includes('API_KEY_INVALID') || msg.includes('400')) {
      return 'Gemini API key rejected. Verify GEMINI_API_KEY in Settings > Secrets.';
    }
    if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      return 'Gemini API permission denied. Check key access in Settings > Secrets.';
    }
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return 'Gemini API quota limit reached. Deterministic verification remains active.';
    }
    return `Gemini request failed: ${msg.slice(0, 140)}`;
  }
  return 'Gemini service unavailable; deterministic verification completed.';
}

interface ComplaintPlanOutput {
  statedIssue: string;
  extractedEntities: string[];
  investigationPlan: string[];
  uncertainties: string[];
}

interface DecisionNarrativeOutput {
  investigationSummary: string;
  decisionExplanation: string;
  recommendedNextAction: string;
  changeSummary?: string;
}

async function runComplaintAnalysisAI(
  complaint: ComplaintMessage,
  customer: Customer,
  merchant: Merchant
): Promise<{
  plan: ComplaintPlanOutput | null;
  log: AgentStepLog;
}> {
  const startedAt = new Date();
  const ai = getAiClient();

  if (!ai) {
    const fallbackPlan: ComplaintPlanOutput = {
      statedIssue: complaint.subject,
      extractedEntities: [
        `Customer: ${customer.name} (${customer.id})`,
        `Merchant: ${merchant.name} (${merchant.id})`,
        `Offer code: ${complaint.offerCodeClaimed}`,
        `Claimed amount: $${complaint.claimedAmount.toFixed(2)}`,
        `Expected benefit: $${complaint.expectedBenefit.toFixed(2)}`,
      ],
      investigationPlan: [
        `Retrieve offer ${complaint.offerCodeClaimed} terms from Promotional Offer Catalog.`,
        'Fetch matching record from Customer Transaction Ledger.',
        'Cross-check final invoice in Merchant Billing System.',
        'Compare dates, eligible amounts, payment status, and discount fields for contradictions.',
        'Screen invoice hash and claim history for reused bills while protecting shared-household fairness.',
      ],
      uncertainties: [
        !complaint.claimedBillId ? 'Customer did not provide a merchant bill identifier.' : 'Invoice authenticity and prior redemption status must be verified.',
        !complaint.claimedTransactionId ? 'Transaction ID not supplied; ledger lookup required.' : 'Payment settlement state requires verification.',
      ],
    };

    const done = new Date();
    return {
      plan: fallbackPlan,
      log: {
        agentId: 'AGT-01',
        agentName: 'Complaint Analysis Agent',
        role: 'Parses customer complaint text and builds a structured multi-step investigation plan.',
        mode: 'Deterministic',
        status: 'warning',
        startedAt: startedAt.toISOString(),
        completedAt: done.toISOString(),
        durationMs: Math.max(8, done.getTime() - startedAt.getTime()),
        summary: 'GEMINI_API_KEY not configured on server; generated structured deterministic intake plan.',
        inputsUsed: [complaint.id, customer.id, merchant.id],
        outputs: fallbackPlan.investigationPlan,
        evidenceRefs: [complaint.id],
        aiError: 'Server GEMINI_API_KEY is not configured. Using structured extraction fallback.',
      },
    };
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        'You are the Complaint Analysis Agent inside TrustResolve X, a promotional offer dispute investigation system. Never invent evidence or assume fraud. Extract stated facts strictly from the customer message and produce a concise, actionable investigation plan.',
      input: JSON.stringify({
        complaintId: complaint.id,
        customerName: customer.name,
        merchantName: merchant.name,
        offerCodeClaimed: complaint.offerCodeClaimed,
        claimedAmount: complaint.claimedAmount,
        claimedDate: complaint.claimedDate,
        expectedBenefit: complaint.expectedBenefit,
        channelClaimed: complaint.channelClaimed,
        subject: complaint.subject,
        message: complaint.message,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            statedIssue: { type: 'string', description: 'One concise sentence describing the dispute.' },
            extractedEntities: {
              type: 'array',
              items: { type: 'string' },
              description: 'Key verifiable facts extracted from the complaint.',
            },
            investigationPlan: {
              type: 'array',
              items: { type: 'string' },
              description: '4 to 6 concrete verification steps to perform.',
            },
            uncertainties: {
              type: 'array',
              items: { type: 'string' },
              description: 'Unverified claims or missing identifiers noted in the message.',
            },
          },
          required: ['statedIssue', 'extractedEntities', 'investigationPlan', 'uncertainties'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}') as ComplaintPlanOutput;
    const done = new Date();
    return {
      plan: parsed,
      log: {
        agentId: 'AGT-01',
        agentName: 'Complaint Analysis Agent',
        role: 'Parses customer complaint text and builds a structured multi-step investigation plan.',
        mode: 'Gemini AI',
        status: 'completed',
        startedAt: startedAt.toISOString(),
        completedAt: done.toISOString(),
        durationMs: Math.max(15, done.getTime() - startedAt.getTime()),
        summary: `Parsed complaint via ${GEMINI_MODEL}; generated ${parsed.investigationPlan?.length || 0}-step investigation plan.`,
        inputsUsed: [complaint.id, customer.id, merchant.id],
        outputs: parsed.investigationPlan || [],
        evidenceRefs: [complaint.id],
      },
    };
  } catch (err) {
    const errMsg = safeFormatAiError(err);
    const done = new Date();
    return {
      plan: null,
      log: {
        agentId: 'AGT-01',
        agentName: 'Complaint Analysis Agent',
        role: 'Parses customer complaint text and builds a structured multi-step investigation plan.',
        mode: 'AI + Deterministic',
        status: 'warning',
        startedAt: startedAt.toISOString(),
        completedAt: done.toISOString(),
        durationMs: Math.max(10, done.getTime() - startedAt.getTime()),
        summary: `Gemini intake unavailable (${errMsg}). Proceeding with deterministic evidence verification.`,
        inputsUsed: [complaint.id],
        outputs: ['Fallback to deterministic evidence checklist.'],
        evidenceRefs: [complaint.id],
        aiError: errMsg,
      },
    };
  }
}

async function runDecisionIntelligenceAI(params: {
  caseId: string;
  complaint: ComplaintMessage;
  customer: Customer;
  merchant: Merchant;
  det: ReturnType<typeof runDeterministicInvestigation>;
  previousDecision?: DecisionReport;
  newEvidence?: SupplementalEvidence;
}): Promise<{
  report: DecisionReport;
  log: AgentStepLog;
}> {
  const startedAt = new Date();
  const ai = getAiClient();
  const { det } = params;

  if (!ai) {
    const fallback = buildFallbackDecisionReport(
      det,
      'Server GEMINI_API_KEY not configured — report generated by deterministic verification engine.'
    );
    if (params.previousDecision && params.newEvidence) {
      fallback.changeSummary = `Re-evaluated with supplemental evidence ${params.newEvidence.id} (${params.newEvidence.type}). Outcome shifted from ${params.previousDecision.outcome} (${params.previousDecision.confidenceScore}%) to ${det.outcome} (${det.confidenceScore}%).`;
    }
    const done = new Date();
    return {
      report: fallback,
      log: {
        agentId: 'AGT-06',
        agentName: 'Decision Intelligence Agent',
        role: 'Synthesizes verified evidence into an explainable, source-cited recommendation.',
        mode: 'Deterministic',
        status: det.outcome === 'HUMAN REVIEW REQUIRED' ? 'warning' : 'completed',
        startedAt: startedAt.toISOString(),
        completedAt: done.toISOString(),
        durationMs: Math.max(12, done.getTime() - startedAt.getTime()),
        summary: `Authoritative outcome locked: ${det.outcome} (${det.confidenceScore}% confidence).`,
        inputsUsed: det.independentSourcesChecked,
        outputs: [fallback.investigationSummary],
        evidenceRefs: det.evidenceItems.map((e) => e.sourceId),
        aiError: 'GEMINI_API_KEY not configured; deterministic summary used.',
      },
    };
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        'You are the Decision Intelligence Agent for TrustResolve X. You MUST respect the authoritative deterministic outcome exactly — never override CLAIM SUPPORTED, CLAIM REJECTED, or HUMAN REVIEW REQUIRED. Never invent evidence, never claim a missing source was checked, and cite exact source IDs provided in the payload. Explain clearly in crisp, enterprise tone. If a previous decision and new evidence are supplied, clearly explain what changed and why in changeSummary.',
      input: JSON.stringify({
        caseId: params.caseId,
        authoritativeOutcome: det.outcome,
        confidenceScore: det.confidenceScore,
        confidenceBasis: det.confidenceBasis,
        customer: params.customer.name,
        merchant: params.merchant.name,
        offerCode: params.complaint.offerCodeClaimed,
        expectedBenefit: params.complaint.expectedBenefit,
        supportingEvidence: det.supportingEvidence,
        contradictingEvidence: det.contradictingEvidence,
        missingInformation: det.missingInformation,
        fairnessNotices: det.fairnessNotices,
        humanReviewReasons: det.humanReviewReasons,
        previousDecision: params.previousDecision
          ? {
              outcome: params.previousDecision.outcome,
              confidenceScore: params.previousDecision.confidenceScore,
              summary: params.previousDecision.investigationSummary,
            }
          : null,
        newSupplementalEvidence: params.newEvidence || null,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            investigationSummary: { type: 'string', description: '2 concise sentences summarizing findings and outcome.' },
            decisionExplanation: { type: 'string', description: 'Detailed evidence-grounded explanation citing exact source IDs.' },
            recommendedNextAction: { type: 'string', description: 'Specific operational next step for support or reviewer.' },
            changeSummary: { type: 'string', description: 'If reopened with new evidence, describe what changed and why.' },
          },
          required: ['investigationSummary', 'decisionExplanation', 'recommendedNextAction'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}') as DecisionNarrativeOutput;
    const report: DecisionReport = {
      outcome: det.outcome,
      confidenceScore: det.confidenceScore,
      confidenceLevel: det.confidenceLevel,
      confidenceBasis: det.confidenceBasis,
      investigationSummary: parsed.investigationSummary || det.deterministicSummary,
      supportingEvidence: det.supportingEvidence,
      contradictingEvidence: det.contradictingEvidence,
      missingInformation: det.missingInformation,
      verificationHighlights: det.verificationHighlights,
      decisionExplanation: parsed.decisionExplanation || det.deterministicExplanation,
      recommendedNextAction: parsed.recommendedNextAction || det.deterministicNextAction,
      humanReviewReasons: det.humanReviewReasons,
      generatedBy: 'gemini+deterministic',
      aiModelUsed: GEMINI_MODEL,
      changeSummary: parsed.changeSummary,
      decidedAt: new Date().toISOString(),
    };

    const done = new Date();
    return {
      report,
      log: {
        agentId: 'AGT-06',
        agentName: 'Decision Intelligence Agent',
        role: 'Synthesizes verified evidence into an explainable, source-cited recommendation.',
        mode: 'AI + Deterministic',
        status: det.outcome === 'HUMAN REVIEW REQUIRED' ? 'warning' : 'completed',
        startedAt: startedAt.toISOString(),
        completedAt: done.toISOString(),
        durationMs: Math.max(20, done.getTime() - startedAt.getTime()),
        summary: `Decision synthesized via ${GEMINI_MODEL} + rule gate: ${det.outcome} (${det.confidenceScore}% confidence).`,
        inputsUsed: det.independentSourcesChecked,
        outputs: [report.investigationSummary],
        evidenceRefs: det.evidenceItems.map((e) => e.sourceId),
      },
    };
  } catch (err) {
    const errMsg = safeFormatAiError(err);
    const fallback = buildFallbackDecisionReport(det, errMsg);
    if (params.previousDecision && params.newEvidence) {
      fallback.changeSummary = `Re-evaluated with ${params.newEvidence.id}. Outcome: ${params.previousDecision.outcome} → ${det.outcome}.`;
    }
    const done = new Date();
    return {
      report: fallback,
      log: {
        agentId: 'AGT-06',
        agentName: 'Decision Intelligence Agent',
        role: 'Synthesizes verified evidence into an explainable, source-cited recommendation.',
        mode: 'AI + Deterministic',
        status: 'warning',
        startedAt: startedAt.toISOString(),
        completedAt: done.toISOString(),
        durationMs: Math.max(15, done.getTime() - startedAt.getTime()),
        summary: `Deterministic outcome ${det.outcome} preserved. AI explanation unavailable: ${errMsg}`,
        inputsUsed: det.independentSourcesChecked,
        outputs: [fallback.investigationSummary],
        evidenceRefs: det.evidenceItems.map((e) => e.sourceId),
        aiError: errMsg,
      },
    };
  }
}

export interface RunFullPipelineParams {
  caseId: string;
  title: string;
  categoryTag: string;
  customer: Customer;
  merchant: Merchant;
  complaint: ComplaintMessage;
  offer: PromotionalOffer | null;
  transaction: TransactionRecord | null;
  bill: MerchantBillRecord | null;
  priorDisputes: PreviousDisputeRecord[];
  fraudIndicators: FraudIndicatorRecord[];
  allCustomers: Customer[];
  supplementalEvidence?: SupplementalEvidence[];
  existingCase?: InvestigationCase;
  newEvidence?: SupplementalEvidence;
  useAI?: boolean;
}

export async function runMultiAgentInvestigation(
  params: RunFullPipelineParams
): Promise<InvestigationCase> {
  const nowIso = new Date().toISOString();
  const useAI = params.useAI !== false;

  // Step 1: Complaint Analysis Agent (Gemini AI when enabled)
  let complaintLog: AgentStepLog;
  let extractedPlan: InvestigationCase['extractedPlan'];

  if (useAI) {
    const aiIntake = await runComplaintAnalysisAI(
      params.complaint,
      params.customer,
      params.merchant
    );
    complaintLog = aiIntake.log;
    if (aiIntake.plan) {
      extractedPlan = {
        ...aiIntake.plan,
        aiStatus: aiIntake.log.mode === 'Gemini AI' ? 'live' : 'unavailable',
        aiError: aiIntake.log.aiError,
      };
    }
  } else {
    complaintLog = {
      agentId: 'AGT-01',
      agentName: 'Complaint Analysis Agent',
      role: 'Parses customer complaint text and builds a structured multi-step investigation plan.',
      mode: 'Deterministic',
      status: 'completed',
      startedAt: nowIso,
      completedAt: nowIso,
      durationMs: 12,
      summary: `Extracted structured claim for offer ${params.complaint.offerCodeClaimed} ($${params.complaint.expectedBenefit.toFixed(2)}).`,
      inputsUsed: [params.complaint.id],
      outputs: [
        `Verify offer ${params.complaint.offerCodeClaimed} validity and terms.`,
        'Cross-check Customer Transaction Ledger and Merchant Billing System.',
        'Check invoice hash uniqueness and apply household fairness guardrail.',
      ],
      evidenceRefs: [params.complaint.id],
    };
    extractedPlan = {
      statedIssue: params.complaint.subject,
      extractedEntities: [
        `${params.customer.name} (${params.customer.id})`,
        `${params.merchant.name} (${params.merchant.id})`,
        `Offer ${params.complaint.offerCodeClaimed}`,
        `Amount $${params.complaint.claimedAmount.toFixed(2)}`,
      ],
      investigationPlan: complaintLog.outputs,
      uncertainties: [
        !params.bill ? 'Merchant bill record not attached at intake.' : 'Requires cross-source agreement check.',
      ],
      aiStatus: 'unavailable',
    };
  }

  // Steps 2, 3, 4, 5, 7: Deterministic Multi-Source Engine
  const det = runDeterministicInvestigation({
    caseId: params.caseId,
    customer: params.customer,
    merchant: params.merchant,
    complaint: params.complaint,
    offer: params.offer,
    transaction: params.transaction,
    bill: params.bill,
    priorDisputes: params.priorDisputes,
    fraudIndicators: params.fraudIndicators,
    supplementalEvidence: params.supplementalEvidence,
    allCustomers: params.allCustomers,
  });

  // Step 6: Decision Intelligence Agent (Rule Gate + Gemini Narrative)
  let decision: DecisionReport;
  let decisionLog: AgentStepLog;

  if (useAI) {
    const aiDecision = await runDecisionIntelligenceAI({
      caseId: params.caseId,
      complaint: params.complaint,
      customer: params.customer,
      merchant: params.merchant,
      det,
      previousDecision: params.existingCase?.decision,
      newEvidence: params.newEvidence,
    });
    decision = aiDecision.report;
    decisionLog = aiDecision.log;
  } else {
    decision = buildFallbackDecisionReport(det);
    if (params.existingCase && params.newEvidence) {
      decision.changeSummary = `Re-evaluated with ${params.newEvidence.id}. Outcome shifted from ${params.existingCase.decision.outcome} to ${det.outcome}.`;
    }
    decisionLog = {
      agentId: 'AGT-06',
      agentName: 'Decision Intelligence Agent',
      role: 'Synthesizes verified evidence into an explainable, source-cited recommendation.',
      mode: 'Deterministic',
      status: det.outcome === 'HUMAN REVIEW REQUIRED' ? 'warning' : 'completed',
      startedAt: nowIso,
      completedAt: nowIso,
      durationMs: 14,
      summary: `Deterministic rule gate determined: ${det.outcome} (${det.confidenceScore}% confidence).`,
      inputsUsed: det.independentSourcesChecked,
      outputs: [decision.investigationSummary],
      evidenceRefs: det.evidenceItems.map((e) => e.sourceId),
    };
  }

  // Ordered sequence AGT-01 -> AGT-07
  const orderedLogs: AgentStepLog[] = [
    complaintLog,
    det.deterministicAgentLogs[0], // Evidence Collection
    det.deterministicAgentLogs[1], // Offer Verification
    det.deterministicAgentLogs[2], // Contradiction Detection
    det.deterministicAgentLogs[3], // Fraud Pattern Detection
    decisionLog,                   // Decision Intelligence
    det.deterministicAgentLogs[4], // Human Review Routing
  ];

  const version = params.existingCase ? params.existingCase.version + 1 : 1;
  const reopenedCount = params.existingCase
    ? params.existingCase.reopenedCount + (params.newEvidence ? 1 : 0)
    : 0;

  const auditEntry: AuditHistoryEntry = {
    version,
    timestamp: nowIso,
    event: params.newEvidence
      ? `Investigation Reopened — New Evidence ${params.newEvidence.id}`
      : params.existingCase
        ? 'Re-run Multi-Agent Analysis'
        : 'Initial Multi-Agent Investigation Completed',
    actor: params.newEvidence ? params.newEvidence.submittedBy : 'TrustResolve X Pipeline',
    previousOutcome: params.existingCase?.decision.outcome,
    newOutcome: decision.outcome,
    previousConfidence: params.existingCase?.decision.confidenceScore,
    newConfidence: decision.confidenceScore,
    changeExplanation:
      decision.changeSummary ||
      (params.existingCase
        ? `Outcome: ${params.existingCase.decision.outcome} → ${decision.outcome}. Confidence: ${params.existingCase.decision.confidenceScore}% → ${decision.confidenceScore}%.`
        : `Initial decision: ${decision.outcome} (${decision.confidenceScore}% confidence) based on ${det.independentSourcesChecked.length} independent source(s).`),
    supplementalEvidenceId: params.newEvidence?.id,
    snapshotDecision: decision,
  };

  const humanReviewQueueItem =
    decision.outcome === 'HUMAN REVIEW REQUIRED'
      ? {
          queuedAt: nowIso,
          priority: det.contradictions.some((c) => c.severity === 'High') || det.isFraudFlagged
            ? 'High' as const
            : det.missingInformation.length > 0
              ? 'Medium' as const
              : 'Low' as const,
          reasons: det.humanReviewReasons.length > 0
            ? det.humanReviewReasons
            : ['Case requires specialist verification before final determination.'],
          checklist: [
            'Verify independent transaction settlement status with payment ledger.',
            det.effectiveBill
              ? 'Confirm merchant invoice authenticity and check if discount was previously applied.'
              : 'Request missing merchant invoice from customer or merchant portal.',
            det.contradictions.length > 0
              ? 'Reconcile conflicting fields between customer transaction and merchant bill.'
              : 'Confirm all offer eligibility rules match documented terms.',
          ],
          resolution: undefined,
        }
      : undefined;

  return {
    id: params.caseId,
    title: params.title,
    version,
    reopenedCount,
    status:
      decision.outcome === 'HUMAN REVIEW REQUIRED'
        ? 'Awaiting Human Review'
        : params.newEvidence
          ? 'Reopened'
          : 'Resolved',
    createdAt: params.existingCase?.createdAt || nowIso,
    updatedAt: nowIso,
    categoryTag: params.categoryTag,
    customer: params.customer,
    merchant: params.merchant,
    complaint: params.complaint,
    offer: params.offer,
    transaction: det.effectiveTransaction,
    bill: det.effectiveBill,
    relatedPriorDisputes: params.priorDisputes.filter((d) => d.customerId === params.customer.id),
    relatedFraudIndicators: params.fraudIndicators.filter(
      (f) =>
        f.relatedCustomerIds.includes(params.customer.id) ||
        (det.effectiveBill && f.relatedBillId === det.effectiveBill.id)
    ),
    supplementalEvidence: params.supplementalEvidence || [],
    extractedPlan,
    evidenceItems: det.evidenceItems,
    verificationChecks: det.verificationChecks,
    contradictions: det.contradictions,
    fraudFindings: det.fraudFindings,
    fairnessNotices: det.fairnessNotices,
    agentLogs: orderedLogs,
    decision,
    evidenceGraph: det.evidenceGraph,
    auditHistory: [...(params.existingCase?.auditHistory || []), auditEntry],
    humanReviewQueueItem,
    independentSourcesChecked: det.independentSourcesChecked,
    sourcesUnavailable: det.sourcesUnavailable,
    isFraudFlagged: det.isFraudFlagged,
  };
}
