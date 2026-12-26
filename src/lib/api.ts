import type {
  DatasetBundle,
  InvestigationCase,
  NewInvestigationInput,
  TestSuiteSummary,
} from '../shared/types.ts';

export interface OverviewStats {
  totalInvestigations: number;
  supported: number;
  rejected: number;
  reviewRequired: number;
  pendingHumanReviews: number;
  fraudFlagged: number;
  fairnessProtected: number;
  reopenedCount: number;
  avgConfidence: number;
  geminiConfigured: boolean;
  datasetCounts: {
    offers: number;
    customers: number;
    merchants: number;
    transactions: number;
    bills: number;
    priorDisputes: number;
    fraudIndicators: number;
  };
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getOverview: () => fetch('/api/overview').then((r) => handleJson<OverviewStats>(r)),
  getDatasets: () => fetch('/api/datasets').then((r) => handleJson<DatasetBundle>(r)),
  getInvestigations: () =>
    fetch('/api/investigations').then((r) => handleJson<InvestigationCase[]>(r)),
  getInvestigation: (id: string) =>
    fetch(`/api/investigations/${encodeURIComponent(id)}`).then((r) =>
      handleJson<InvestigationCase>(r)
    ),
  createInvestigation: (input: NewInvestigationInput) =>
    fetch('/api/investigations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }).then((r) => handleJson<InvestigationCase>(r)),
  reanalyzeInvestigation: (id: string) =>
    fetch(`/api/investigations/${encodeURIComponent(id)}/reanalyze`, {
      method: 'POST',
    }).then((r) => handleJson<InvestigationCase>(r)),
  submitSupplementalEvidence: (
    id: string,
    payload: {
      submittedBy: string;
      type: 'merchant_bill' | 'transaction_receipt' | 'bank_statement' | 'customer_note' | 'merchant_correction';
      summary: string;
      billId?: string;
      invoiceNumber?: string;
      transactionId?: string;
      verifiedAmount?: number;
      eligibleAmount?: number;
      verifiedDate?: string;
      paymentStatus?: 'SETTLED' | 'PENDING' | 'VOIDED' | 'REFUNDED';
      billStatus?: 'PAID' | 'CANCELLED' | 'REFUNDED' | 'ADJUSTED';
      channel?: 'online' | 'in_store' | 'app';
      category?: string;
    }
  ) =>
    fetch(`/api/investigations/${encodeURIComponent(id)}/evidence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => handleJson<InvestigationCase>(r)),
  submitHumanReview: (
    id: string,
    payload: {
      reviewerName: string;
      action: 'APPROVE_SUPPORTED' | 'CONFIRM_REJECTED' | 'REQUEST_MORE_EVIDENCE';
      notes: string;
    }
  ) =>
    fetch(`/api/investigations/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => handleJson<InvestigationCase>(r)),
  runTests: () =>
    fetch('/api/tests/run', { method: 'POST' }).then((r) =>
      handleJson<TestSuiteSummary>(r)
    ),
};
