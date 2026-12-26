import { useState } from 'react';
import {
  AlertTriangle,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Scale,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { InvestigationCase } from '../shared/types.ts';
import {
  EvidenceStatusText,
  OutcomeLabel,
  formatCurrency,
  formatShortDate,
} from './StatusText.tsx';

interface InvestigationWorkspaceProps {
  investigations: InvestigationCase[];
  activeCase: InvestigationCase | null;
  onSelectCase: (id: string) => void;
  onCaseUpdated: (updated: InvestigationCase) => void;
  onNavigate: (view: string) => void;
}

export function InvestigationWorkspace({
  investigations,
  activeCase,
  onSelectCase,
  onCaseUpdated,
  onNavigate,
}: InvestigationWorkspaceProps) {
  const [reanalyzing, setReanalyzing] = useState(false);
  const [showAddEvidence, setShowAddEvidence] = useState(false);
  const [evLoading, setEvLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [evForm, setEvForm] = useState({
    submittedBy: 'Merchant Billing Portal',
    type: 'merchant_bill' as 'merchant_bill' | 'transaction_receipt' | 'bank_statement' | 'customer_note' | 'merchant_correction',
    invoiceNumber: 'INV-CA-2026-5601',
    verifiedAmount: '175.00',
    eligibleAmount: '160.00',
    verifiedDate: '2026-12-21',
    billStatus: 'PAID' as 'PAID' | 'CANCELLED' | 'REFUNDED' | 'ADJUSTED',
    paymentStatus: 'SETTLED' as 'SETTLED' | 'PENDING' | 'VOIDED' | 'REFUNDED',
    summary: 'Synced merchant invoice confirming paid outerwear purchase ($160 eligible) with zero promo discount applied.',
  });

  if (!activeCase) {
    return (
      <div className="bg-surface border border-hairline rounded-lg p-12 text-center">
        <p className="text-sm text-ink-secondary">No investigation selected.</p>
        <button
          onClick={() => onNavigate('new')}
          className="mt-4 px-4 py-2 text-xs font-medium text-white bg-accent rounded-md cursor-pointer"
        >
          Create First Investigation
        </button>
      </div>
    );
  }

  const handleReanalyze = async () => {
    setReanalyzing(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.reanalyzeInvestigation(activeCase.id);
      onCaseUpdated(updated);
      setNotice('Investigation re-evaluated with current evidence and multi-agent pipeline.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-analyze investigation.');
    } finally {
      setReanalyzing(false);
    }
  };

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setEvLoading(true);
    setError(null);
    setNotice(null);
    try {
      const isBill = evForm.type === 'merchant_bill' || evForm.type === 'merchant_correction';
      const isTxn = evForm.type === 'transaction_receipt' || evForm.type === 'bank_statement';
      const updated = await api.submitSupplementalEvidence(activeCase.id, {
        submittedBy: evForm.submittedBy,
        type: evForm.type,
        summary: evForm.summary,
        invoiceNumber: isBill ? evForm.invoiceNumber || undefined : undefined,
        verifiedAmount: evForm.verifiedAmount ? Number(evForm.verifiedAmount) : undefined,
        eligibleAmount: evForm.eligibleAmount ? Number(evForm.eligibleAmount) : undefined,
        verifiedDate: evForm.verifiedDate || undefined,
        billStatus: isBill ? evForm.billStatus : undefined,
        paymentStatus: isTxn ? evForm.paymentStatus : undefined,
      });
      onCaseUpdated(updated);
      setShowAddEvidence(false);
      setNotice(
        `Adaptive re-investigation complete (v${updated.version}). New outcome: ${updated.decision.outcome} (${updated.decision.confidenceScore}% confidence).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit supplemental evidence.');
    } finally {
      setEvLoading(false);
    }
  };

  const prefillMissingBillExample = () => {
    setEvForm({
      submittedBy: 'Merchant Billing Webhook',
      type: 'merchant_bill',
      invoiceNumber: `INV-${activeCase.merchant.id.replace('MER-', '')}-SUP`,
      verifiedAmount: String(activeCase.transaction?.amount ?? activeCase.complaint.claimedAmount),
      eligibleAmount: String(activeCase.transaction?.eligibleAmount ?? activeCase.complaint.claimedAmount),
      verifiedDate: activeCase.transaction?.date ?? activeCase.complaint.claimedDate,
      billStatus: 'PAID',
      paymentStatus: 'SETTLED',
      summary: 'Verified final merchant invoice attached with matching order total and zero prior promo discount applied.',
    });
    setShowAddEvidence(true);
  };

  return (
    <div className="space-y-6">
      {/* Case Selector Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <select
            value={activeCase.id}
            onChange={(e) => {
              onSelectCase(e.target.value);
              setNotice(null);
              setError(null);
            }}
            aria-label="Select investigation case"
            className="px-3 py-2 text-sm font-mono bg-surface border border-hairline rounded-md text-ink shrink-0 cursor-pointer"
          >
            {investigations.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.id} — {inv.customer.name} ({inv.complaint.offerCodeClaimed})
              </option>
            ))}
          </select>
          <div className="text-xs text-ink-muted truncate">
            v{activeCase.version} · {activeCase.status} · Updated {formatShortDate(activeCase.updatedAt)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('graph')}
            className="px-3 py-2 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-surface-subtle whitespace-nowrap shrink-0 cursor-pointer"
          >
            Evidence Graph
          </button>
          <button
            onClick={handleReanalyze}
            disabled={reanalyzing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-surface-subtle disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{reanalyzing ? 'Running...' : 'Re-Run AI Audit'}</span>
          </button>
          <button
            onClick={() => {
              if (!showAddEvidence && !activeCase.bill) {
                prefillMissingBillExample();
              } else {
                setShowAddEvidence(!showAddEvidence);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Submit New Evidence</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 text-sm text-rejected bg-rejected-soft border border-rejected/20 rounded-md">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 text-sm text-supported bg-supported-soft border border-supported/20 rounded-md">
          {notice}
        </div>
      )}

      {/* Case Verdict Header */}
      <div className="bg-surface border border-hairline rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span className="font-mono text-ink font-medium">{activeCase.id}</span>
              <span>·</span>
              <span>{activeCase.categoryTag}</span>
              <span>·</span>
              <span>{activeCase.customer.name}</span>
              <span>·</span>
              <span>{activeCase.merchant.name}</span>
              <span>·</span>
              <span className="font-mono">{activeCase.complaint.offerCodeClaimed}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
              {activeCase.title}
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {activeCase.decision.investigationSummary}
            </p>
            {activeCase.decision.changeSummary && (
              <div className="mt-3 p-3 bg-accent-soft border border-hairline rounded-md text-xs text-ink">
                <span className="font-semibold">Change Analysis: </span>
                {activeCase.decision.changeSummary}
              </div>
            )}
          </div>

          <div className="shrink-0 lg:text-right space-y-1">
            <div className="text-xs text-ink-muted">Authoritative Outcome</div>
            <div className="text-base">
              <OutcomeLabel outcome={activeCase.decision.outcome} />
            </div>
            <div className="text-sm font-mono tabular-nums text-ink">
              {activeCase.decision.confidenceScore}% confidence ({activeCase.decision.confidenceLevel})
            </div>
            <div className="text-xs text-ink-muted">
              Benefit claimed: <span className="font-mono tabular-nums text-ink">{formatCurrency(activeCase.complaint.expectedBenefit)}</span>
            </div>
          </div>
        </div>

        {/* Confidence basis & AI notice */}
        <div className="mt-5 pt-4 border-t border-hairline flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-ink-muted">
          <span>{activeCase.decision.confidenceBasis}</span>
          <span>
            Engine: {activeCase.decision.generatedBy === 'gemini+deterministic' ? `Gemini (${activeCase.decision.aiModelUsed}) + Deterministic Gate` : 'Deterministic Rule Engine'}
          </span>
        </div>
        {activeCase.decision.aiNotice && (
          <div className="mt-2 text-xs text-review">
            AI Notice: {activeCase.decision.aiNotice}
          </div>
        )}
      </div>

      {/* Adaptive Investigation: Supplemental Evidence Form */}
      {showAddEvidence && (
        <form onSubmit={handleSubmitEvidence} className="bg-surface border border-accent/40 rounded-lg p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Adaptive Re-Investigation — Submit New Evidence
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Submitting new evidence reopens {activeCase.id}, archives the previous decision (v{activeCase.version}) in audit history, recalculates all rules, and explains what changed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddEvidence(false)}
              className="text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">Evidence Type</span>
              <select
                value={evForm.type}
                onChange={(e) =>
                  setEvForm({
                    ...evForm,
                    type: e.target.value as typeof evForm.type,
                  })
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
              >
                <option value="merchant_bill">Merchant Bill / Invoice</option>
                <option value="merchant_correction">Merchant Correction</option>
                <option value="transaction_receipt">Transaction Receipt</option>
                <option value="bank_statement">Bank Statement</option>
                <option value="customer_note">Customer Clarification</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">Submitted By</span>
              <input
                type="text"
                value={evForm.submittedBy}
                onChange={(e) => setEvForm({ ...evForm, submittedBy: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">Invoice / Ref Number</span>
              <input
                type="text"
                value={evForm.invoiceNumber}
                onChange={(e) => setEvForm({ ...evForm, invoiceNumber: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-white border border-hairline rounded-md"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">Verified Total ($)</span>
              <input
                type="number"
                step="0.01"
                value={evForm.verifiedAmount}
                onChange={(e) => setEvForm({ ...evForm, verifiedAmount: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-hairline rounded-md"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">Net Eligible Amount ($)</span>
              <input
                type="number"
                step="0.01"
                value={evForm.eligibleAmount}
                onChange={(e) => setEvForm({ ...evForm, eligibleAmount: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-hairline rounded-md"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">Verified Status</span>
              {evForm.type === 'merchant_bill' || evForm.type === 'merchant_correction' ? (
                <select
                  value={evForm.billStatus}
                  onChange={(e) => setEvForm({ ...evForm, billStatus: e.target.value as typeof evForm.billStatus })}
                  className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
                >
                  <option value="PAID">PAID</option>
                  <option value="ADJUSTED">ADJUSTED</option>
                  <option value="REFUNDED">REFUNDED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              ) : (
                <select
                  value={evForm.paymentStatus}
                  onChange={(e) => setEvForm({ ...evForm, paymentStatus: e.target.value as typeof evForm.paymentStatus })}
                  className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
                >
                  <option value="SETTLED">SETTLED</option>
                  <option value="PENDING">PENDING</option>
                  <option value="REFUNDED">REFUNDED</option>
                  <option value="VOIDED">VOIDED</option>
                </select>
              )}
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Evidence Summary &amp; Traceable Detail</span>
            <textarea
              rows={2}
              value={evForm.summary}
              onChange={(e) => setEvForm({ ...evForm, summary: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
              required
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={evLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {evLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{evLoading ? 'Re-Evaluating Case...' : 'Reopen & Recalculate Decision'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Fairness Notice */}
      {activeCase.fairnessNotices.length > 0 && (
        <div className="bg-supported-soft border border-supported/25 rounded-lg p-4 flex items-start gap-3">
          <Scale className="w-4 h-4 text-supported shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-ink space-y-1">
            <div className="font-semibold text-supported text-xs">Fairness Guardrail Applied</div>
            {activeCase.fairnessNotices.map((n, i) => (
              <p key={i} className="text-xs text-ink-secondary leading-relaxed">{n}</p>
            ))}
          </div>
        </div>
      )}

      {/* Contradictions Banner */}
      {activeCase.contradictions.length > 0 && (
        <div className="bg-rejected-soft border border-rejected/25 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-rejected">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{activeCase.contradictions.length} Cross-Source Contradiction(s) Detected</span>
          </div>
          <div className="divide-y divide-rejected/15">
            {activeCase.contradictions.map((c) => (
              <div key={c.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                <div className="font-semibold text-ink">
                  {c.field} · <span className="text-rejected">{c.severity} severity</span>
                </div>
                <div className="mt-1 text-ink-secondary">
                  <span className="font-mono">{c.sourceAId}</span> ({c.sourceALabel}): <span className="font-medium text-ink">{c.sourceAValue}</span>
                  {' '}vs{' '}
                  <span className="font-mono">{c.sourceBId}</span> ({c.sourceBLabel}): <span className="font-medium text-ink">{c.sourceBValue}</span>
                </div>
                <p className="mt-0.5 text-ink-muted">{c.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Two-Column Verification & Customer Message */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Deterministic Verification Checks</h2>
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              {activeCase.verificationChecks.filter((c) => c.passed).length}/{activeCase.verificationChecks.length} passed
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-2.5 px-6 whitespace-nowrap">Check</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Finding</th>
                  <th className="py-2.5 px-6 whitespace-nowrap">Source IDs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {activeCase.verificationChecks.map((chk) => (
                  <tr key={chk.id}>
                    <td className="py-3 px-6 font-medium text-ink whitespace-nowrap">{chk.name}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <EvidenceStatusText status={chk.status} />
                    </td>
                    <td className="py-3 px-4 text-ink-secondary min-w-[240px]">
                      <div>{chk.summary}</div>
                      {(chk.expectedValue || chk.actualValue) && (
                        <div className="mt-1 font-mono text-[11px] text-ink-muted">
                          Expected: {chk.expectedValue || '—'} · Actual: {chk.actualValue || '—'}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-6 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {chk.sourceIds.length > 0 ? chk.sourceIds.join(', ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-surface border border-hairline rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Customer Complaint Record</h2>
            <div className="text-xs font-mono text-ink-muted">
              {activeCase.complaint.id} · {activeCase.complaint.submittedAt.slice(0, 10)}
            </div>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {activeCase.complaint.message}
            </p>
            <div className="pt-3 border-t border-hairline text-xs space-y-1 text-ink-secondary">
              <div>Claimed total: <span className="font-mono tabular-nums text-ink">{formatCurrency(activeCase.complaint.claimedAmount)}</span></div>
              <div>Expected benefit: <span className="font-mono tabular-nums text-ink">{formatCurrency(activeCase.complaint.expectedBenefit)}</span></div>
              <div>Channel: <span className="font-mono text-ink">{activeCase.complaint.channelClaimed}</span></div>
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <History className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              <span>Audit History</span>
            </div>
            <div className="space-y-3">
              {activeCase.auditHistory.slice().reverse().map((h) => (
                <div key={h.version} className="pb-3 border-b border-hairline last:pb-0 last:border-b-0 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">v{h.version} · {h.event}</span>
                    <span className="font-mono text-[11px] text-ink-muted shrink-0">
                      {h.newConfidence}%
                    </span>
                  </div>
                  <div className="text-ink-muted">
                    {h.previousOutcome ? `${h.previousOutcome} → ` : ''}{h.newOutcome}
                  </div>
                  <p className="text-ink-secondary leading-relaxed">{h.changeExplanation}</p>
                  <div className="text-[11px] text-ink-muted">{h.actor} · {formatShortDate(h.timestamp)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
