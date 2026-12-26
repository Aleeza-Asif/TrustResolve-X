import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { InvestigationCase } from '../shared/types.ts';
import { OutcomeLabel, formatCurrency, formatShortDate } from './StatusText.tsx';

interface HumanReviewQueueViewProps {
  investigations: InvestigationCase[];
  onSelectCase: (id: string) => void;
  onCaseUpdated: (updated: InvestigationCase) => void;
}

export function HumanReviewQueueView({
  investigations,
  onSelectCase,
  onCaseUpdated,
}: HumanReviewQueueViewProps) {
  const queueCases = investigations.filter(
    (inv) =>
      inv.humanReviewQueueItem ||
      inv.decision.outcome === 'HUMAN REVIEW REQUIRED'
  );
  const pendingCases = queueCases.filter((c) => !c.humanReviewQueueItem?.resolution);
  const resolvedCases = queueCases.filter((c) => c.humanReviewQueueItem?.resolution);

  const [selectedId, setSelectedId] = useState<string>(
    pendingCases[0]?.id || queueCases[0]?.id || ''
  );
  const [reviewerName, setReviewerName] = useState('Jordan Ellis (Lead Analyst)');
  const [action, setAction] = useState<'APPROVE_SUPPORTED' | 'CONFIRM_REJECTED' | 'REQUEST_MORE_EVIDENCE'>('REQUEST_MORE_EVIDENCE');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const current = queueCases.find((c) => c.id === selectedId) || pendingCases[0] || queueCases[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await api.submitHumanReview(current.id, {
        reviewerName,
        action,
        notes,
      });
      onCaseUpdated(updated);
      setSuccess(`Recorded human review decision on ${updated.id}: ${updated.decision.outcome}.`);
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save human review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Human Review Queue
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Uncertain, incomplete, conflicting, and high-velocity cases routed for specialist judgment. Automated rejection is blocked whenever evidence is ambiguous.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 bg-surface border border-hairline rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-hairline">
        <div className="p-4">
          <div className="text-xs text-ink-muted">Pending Human Review</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-review">
            {pendingCases.length}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Reviewer Decisions Completed</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-supported">
            {resolvedCases.length}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Total Escalated</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-ink">
            {queueCases.length}
          </div>
        </div>
      </div>

      {queueCases.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-lg p-12 text-center text-sm text-ink-secondary">
          No cases currently require human review.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Queue List */}
          <div className="bg-surface border border-hairline rounded-lg divide-y divide-hairline overflow-hidden h-fit">
            {queueCases.map((inv) => {
              const isSelected = current?.id === inv.id;
              const isResolved = Boolean(inv.humanReviewQueueItem?.resolution);
              return (
                <button
                  key={inv.id}
                  onClick={() => {
                    setSelectedId(inv.id);
                    setError(null);
                    setSuccess(null);
                  }}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-accent-soft' : 'hover:bg-canvas'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-ink">{inv.id}</span>
                    <span className={isResolved ? 'text-supported font-medium' : 'text-review font-medium'}>
                      {isResolved ? 'Reviewed' : `${inv.humanReviewQueueItem?.priority || 'Medium'} Priority`}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-ink truncate">{inv.title}</div>
                  <div className="mt-1 text-xs text-ink-muted">
                    {inv.customer.name} · {formatCurrency(inv.complaint.expectedBenefit)} · {inv.decision.confidenceScore}% conf.
                  </div>
                </button>
              );
            })}
          </div>

          {/* Review Workbench */}
          {current && (
            <div className="lg:col-span-2 bg-surface border border-hairline rounded-lg p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-hairline">
                <div>
                  <div className="text-xs font-mono text-ink-muted">
                    {current.id} · {current.categoryTag} · Queued {formatShortDate(current.humanReviewQueueItem?.queuedAt || current.updatedAt)}
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-ink">{current.title}</h2>
                  <div className="mt-1 text-xs">
                    <OutcomeLabel outcome={current.decision.outcome} />
                  </div>
                </div>
                <button
                  onClick={() => onSelectCase(current.id)}
                  className="px-3 py-1.5 text-xs font-medium text-accent bg-surface border border-hairline rounded-md hover:bg-canvas whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Full Case
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div>
                  <div className="font-semibold text-ink mb-2">Escalation Reasons</div>
                  <ul className="space-y-1.5 text-ink-secondary leading-relaxed">
                    {(current.humanReviewQueueItem?.reasons || current.decision.humanReviewReasons).map((r, i) => (
                      <li key={i}>· {r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-ink mb-2">Analyst Verification Checklist</div>
                  <ul className="space-y-1.5 text-ink-secondary leading-relaxed">
                    {(current.humanReviewQueueItem?.checklist || []).map((item, i) => (
                      <li key={i}>· {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {current.humanReviewQueueItem?.resolution && (
                <div className="p-4 bg-supported-soft border border-supported/25 rounded-md text-xs space-y-1">
                  <div className="font-semibold text-supported">
                    Reviewed by {current.humanReviewQueueItem.resolution.reviewerName} on{' '}
                    {formatShortDate(current.humanReviewQueueItem.resolution.reviewedAt)}
                  </div>
                  <div className="text-ink">
                    Action: {current.humanReviewQueueItem.resolution.action.replace(/_/g, ' ')} →{' '}
                    {current.humanReviewQueueItem.resolution.finalOutcome}
                  </div>
                  <p className="text-ink-secondary">{current.humanReviewQueueItem.resolution.notes}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="pt-4 border-t border-hairline space-y-4">
                <h3 className="text-sm font-semibold text-ink">Record Specialist Decision</h3>
                {error && (
                  <div className="p-3 text-xs text-rejected bg-rejected-soft border border-rejected/20 rounded-md">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="p-3 text-xs text-supported bg-supported-soft border border-supported/20 rounded-md">
                    {success}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-ink-secondary">Reviewer Name</span>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-ink-secondary">Decision Action</span>
                    <select
                      value={action}
                      onChange={(e) => setAction(e.target.value as typeof action)}
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
                    >
                      <option value="APPROVE_SUPPORTED">Approve — Claim Supported</option>
                      <option value="CONFIRM_REJECTED">Confirm — Claim Rejected</option>
                      <option value="REQUEST_MORE_EVIDENCE">Keep Open — Request More Evidence</option>
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-ink-secondary">Reviewer Rationale &amp; Audit Notes</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Cite the evidence checked and why this determination is appropriate..."
                    className="mt-1 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md"
                    required
                  />
                </label>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Decision to Audit Log</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
