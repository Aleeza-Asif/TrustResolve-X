import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { executeCompetitionTestSuite } from './src/data/testCases.ts';
import type { ComplaintMessage, DecisionOutcome, SupplementalEvidence } from './src/shared/types.ts';
import { runMultiAgentInvestigation } from './server/agents.ts';
import { getStore, saveStore } from './server/store.ts';

const PORT = Number(process.env.PORT || 3000);

const newInvestigationSchema = z.object({
  customerId: z.string().min(1).max(64),
  merchantId: z.string().min(1).max(64),
  offerCode: z.string().min(1).max(40),
  claimedOrderRef: z.string().max(80).optional(),
  claimedTransactionId: z.string().max(80).optional(),
  claimedBillId: z.string().max(80).optional(),
  claimedAmount: z.number().finite().positive().max(100000),
  claimedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expectedBenefit: z.number().finite().positive().max(10000),
  channelClaimed: z.enum(['online', 'in_store', 'app']),
  subject: z.string().min(3).max(160),
  message: z.string().min(5).max(3000),
});

const supplementalEvidenceSchema = z.object({
  submittedBy: z.string().min(2).max(100).default('Customer / Merchant Portal'),
  type: z.enum([
    'merchant_bill',
    'transaction_receipt',
    'bank_statement',
    'customer_note',
    'merchant_correction',
  ]),
  summary: z.string().min(3).max(1000),
  billId: z.string().max(80).optional(),
  invoiceNumber: z.string().max(80).optional(),
  transactionId: z.string().max(80).optional(),
  verifiedAmount: z.number().finite().positive().max(100000).optional(),
  eligibleAmount: z.number().finite().positive().max(100000).optional(),
  verifiedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  paymentStatus: z.enum(['SETTLED', 'PENDING', 'VOIDED', 'REFUNDED']).optional(),
  billStatus: z.enum(['PAID', 'CANCELLED', 'REFUNDED', 'ADJUSTED']).optional(),
  offerCode: z.string().max(40).optional(),
  category: z.string().max(60).optional(),
  channel: z.enum(['online', 'in_store', 'app']).optional(),
  includesExcludedItems: z.boolean().optional(),
  billFingerprint: z.string().max(100).optional(),
});

const humanReviewSchema = z.object({
  reviewerName: z.string().min(2).max(100),
  action: z.enum(['APPROVE_SUPPORTED', 'CONFIRM_REJECTED', 'REQUEST_MORE_EVIDENCE']),
  notes: z.string().min(3).max(1500),
});

function hasGeminiKey(): boolean {
  const k = process.env.GEMINI_API_KEY;
  return Boolean(k && k !== 'MY_GEMINI_API_KEY' && k.trim().length >= 10);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers appropriate for iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'TrustResolve X',
      geminiConfigured: hasGeminiKey(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/datasets', async (_req, res) => {
    const store = await getStore();
    res.json(store.datasets);
  });

  app.get('/api/overview', async (_req, res) => {
    const store = await getStore();
    const cases = store.investigations;
    const supported = cases.filter((c) => c.decision.outcome === 'CLAIM SUPPORTED').length;
    const rejected = cases.filter((c) => c.decision.outcome === 'CLAIM REJECTED').length;
    const reviewRequired = cases.filter((c) => c.decision.outcome === 'HUMAN REVIEW REQUIRED').length;
    const fraudFlagged = cases.filter((c) => c.isFraudFlagged).length;
    const reopenedCount = cases.reduce((sum, c) => sum + c.reopenedCount, 0);
    const fairnessProtected = cases.filter((c) => c.fairnessNotices.length > 0 && !c.isFraudFlagged).length;
    const avgConfidence = cases.length > 0
      ? Math.round(cases.reduce((sum, c) => sum + c.decision.confidenceScore, 0) / cases.length)
      : 0;

    res.json({
      totalInvestigations: cases.length,
      supported,
      rejected,
      reviewRequired,
      pendingHumanReviews: cases.filter((c) => c.humanReviewQueueItem && !c.humanReviewQueueItem.resolution).length,
      fraudFlagged,
      fairnessProtected,
      reopenedCount,
      avgConfidence,
      geminiConfigured: hasGeminiKey(),
      datasetCounts: {
        offers: store.datasets.offers.length,
        customers: store.datasets.customers.length,
        merchants: store.datasets.merchants.length,
        transactions: store.datasets.transactions.length,
        bills: store.datasets.bills.length,
        priorDisputes: store.datasets.priorDisputes.length,
        fraudIndicators: store.datasets.fraudIndicators.length,
      },
    });
  });

  app.get('/api/investigations', async (_req, res) => {
    const store = await getStore();
    res.json(store.investigations);
  });

  app.get('/api/investigations/:id', async (req, res) => {
    const store = await getStore();
    const found = store.investigations.find((c) => c.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Investigation case not found.' });
      return;
    }
    res.json(found);
  });

  app.post('/api/investigations', async (req, res) => {
    const parsed = newInvestigationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid investigation payload.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const input = parsed.data;
    const store = await getStore();
    const customer = store.datasets.customers.find((c) => c.id === input.customerId);
    const merchant = store.datasets.merchants.find((m) => m.id === input.merchantId);

    if (!customer || !merchant) {
      res.status(400).json({ error: 'Selected customer or merchant does not exist in dataset.' });
      return;
    }

    const offer =
      store.datasets.offers.find(
        (o) => o.code.toUpperCase() === input.offerCode.trim().toUpperCase()
      ) || null;

    const transaction = input.claimedTransactionId?.trim()
      ? store.datasets.transactions.find((t) => t.id === input.claimedTransactionId!.trim()) || null
      : null;

    const bill = input.claimedBillId?.trim()
      ? store.datasets.bills.find((b) => b.id === input.claimedBillId!.trim()) || null
      : null;

    const nextNum = store.investigations.length + 1;
    const caseId = `INV-2026-${String(nextNum).padStart(2, '0')}`;
    const msgId = `MSG-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const complaint: ComplaintMessage = {
      id: msgId,
      customerId: customer.id,
      merchantId: merchant.id,
      offerCodeClaimed: input.offerCode.trim().toUpperCase(),
      claimedOrderRef: input.claimedOrderRef?.trim() || undefined,
      claimedTransactionId: input.claimedTransactionId?.trim() || undefined,
      claimedBillId: input.claimedBillId?.trim() || undefined,
      claimedAmount: input.claimedAmount,
      claimedDate: input.claimedDate,
      expectedBenefit: input.expectedBenefit,
      channelClaimed: input.channelClaimed,
      subject: input.subject.trim(),
      message: input.message.trim(),
      submittedAt: new Date().toISOString(),
    };

    try {
      const inv = await runMultiAgentInvestigation({
        caseId,
        title: complaint.subject,
        categoryTag: 'New Investigation',
        customer,
        merchant,
        complaint,
        offer,
        transaction,
        bill,
        priorDisputes: store.datasets.priorDisputes,
        fraudIndicators: store.datasets.fraudIndicators,
        allCustomers: store.datasets.customers,
        useAI: true,
      });

      store.investigations.unshift(inv);
      await saveStore(store);
      res.status(201).json(inv);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Investigation pipeline failed.',
      });
    }
  });

  app.post('/api/investigations/:id/reanalyze', async (req, res) => {
    const store = await getStore();
    const idx = store.investigations.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Investigation case not found.' });
      return;
    }

    const existing = store.investigations[idx];
    try {
      const updated = await runMultiAgentInvestigation({
        caseId: existing.id,
        title: existing.title,
        categoryTag: existing.categoryTag,
        customer: existing.customer,
        merchant: existing.merchant,
        complaint: existing.complaint,
        offer: existing.offer,
        transaction: existing.transaction,
        bill: existing.bill,
        priorDisputes: store.datasets.priorDisputes,
        fraudIndicators: store.datasets.fraudIndicators,
        allCustomers: store.datasets.customers,
        supplementalEvidence: existing.supplementalEvidence,
        existingCase: existing,
        useAI: true,
      });

      store.investigations[idx] = updated;
      await saveStore(store);
      res.json(updated);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Re-analysis failed.',
      });
    }
  });

  app.post('/api/investigations/:id/evidence', async (req, res) => {
    const parsed = supplementalEvidenceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid supplemental evidence payload.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const store = await getStore();
    const idx = store.investigations.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Investigation case not found.' });
      return;
    }

    const existing = store.investigations[idx];
    const supId = `SUP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const newEvidence: SupplementalEvidence = {
      id: supId,
      submittedAt: new Date().toISOString(),
      ...parsed.data,
    };

    try {
      const allSup = [...existing.supplementalEvidence, newEvidence];
      const baseTxn = existing.complaint.claimedTransactionId
        ? store.datasets.transactions.find((t) => t.id === existing.complaint.claimedTransactionId) || null
        : null;
      const baseBill = existing.complaint.claimedBillId
        ? store.datasets.bills.find((b) => b.id === existing.complaint.claimedBillId) || null
        : null;

      const updated = await runMultiAgentInvestigation({
        caseId: existing.id,
        title: existing.title,
        categoryTag: existing.categoryTag,
        customer: existing.customer,
        merchant: existing.merchant,
        complaint: existing.complaint,
        offer: existing.offer,
        transaction: baseTxn,
        bill: baseBill,
        priorDisputes: store.datasets.priorDisputes,
        fraudIndicators: store.datasets.fraudIndicators,
        allCustomers: store.datasets.customers,
        supplementalEvidence: allSup,
        existingCase: existing,
        newEvidence,
        useAI: true,
      });

      store.investigations[idx] = updated;
      await saveStore(store);
      res.json(updated);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Adaptive re-investigation failed.',
      });
    }
  });

  app.post('/api/investigations/:id/review', async (req, res) => {
    const parsed = humanReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid human review payload.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const store = await getStore();
    const idx = store.investigations.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Investigation case not found.' });
      return;
    }

    const existing = store.investigations[idx];
    const nowIso = new Date().toISOString();
    const prevOutcome = existing.decision.outcome;
    const finalOutcome: DecisionOutcome =
      parsed.data.action === 'APPROVE_SUPPORTED'
        ? 'CLAIM SUPPORTED'
        : parsed.data.action === 'CONFIRM_REJECTED'
          ? 'CLAIM REJECTED'
          : 'HUMAN REVIEW REQUIRED';

    const resolution = {
      reviewerName: parsed.data.reviewerName.trim(),
      reviewedAt: nowIso,
      action: parsed.data.action,
      finalOutcome,
      notes: parsed.data.notes.trim(),
    } as const;

    const updated = {
      ...existing,
      version: existing.version + 1,
      updatedAt: nowIso,
      status: finalOutcome === 'HUMAN REVIEW REQUIRED' ? 'Awaiting Human Review' as const : 'Resolved' as const,
      decision: {
        ...existing.decision,
        outcome: finalOutcome,
        decidedAt: nowIso,
        changeSummary: `Human reviewer ${resolution.reviewerName} recorded action ${resolution.action}: ${resolution.notes}`,
        recommendedNextAction:
          finalOutcome === 'CLAIM SUPPORTED'
            ? `Human-approved credit payout for ${existing.customer.name}.`
            : finalOutcome === 'CLAIM REJECTED'
              ? 'Send human-verified rejection determination with cited evidence.'
              : 'Await requested evidence from customer or merchant before re-review.',
      },
      humanReviewQueueItem: {
        queuedAt: existing.humanReviewQueueItem?.queuedAt || nowIso,
        priority: existing.humanReviewQueueItem?.priority || 'Medium',
        reasons: existing.humanReviewQueueItem?.reasons || ['Manual specialist escalation'],
        checklist: existing.humanReviewQueueItem?.checklist || [],
        assignedTo: resolution.reviewerName,
        resolution,
      },
      auditHistory: [
        ...existing.auditHistory,
        {
          version: existing.version + 1,
          timestamp: nowIso,
          event: `Human Review Decision — ${resolution.action.replace(/_/g, ' ')}`,
          actor: resolution.reviewerName,
          previousOutcome: prevOutcome,
          newOutcome: finalOutcome,
          previousConfidence: existing.decision.confidenceScore,
          newConfidence: existing.decision.confidenceScore,
          changeExplanation: resolution.notes,
        },
      ],
    };

    store.investigations[idx] = updated;
    await saveStore(store);
    res.json(updated);
  });

  app.post('/api/tests/run', async (_req, res) => {
    const store = await getStore();
    const summary = executeCompetitionTestSuite(store.datasets.customers);
    res.json(summary);
  });

  // Frontend serving (Vite dev middleware in development, static dist in production)
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TrustResolve X server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TrustResolve X server:', err);
  process.exit(1);
});
