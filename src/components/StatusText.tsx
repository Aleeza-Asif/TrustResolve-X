import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import type { DecisionOutcome, EvidenceStatus } from '../shared/types.ts';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function OutcomeLabel({
  outcome,
  showIcon = true,
  className = '',
}: {
  outcome: DecisionOutcome;
  showIcon?: boolean;
  className?: string;
}) {
  if (outcome === 'CLAIM SUPPORTED') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-semibold text-supported whitespace-nowrap ${className}`}>
        {showIcon && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
        <span>Claim Supported</span>
      </span>
    );
  }
  if (outcome === 'CLAIM REJECTED') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-semibold text-rejected whitespace-nowrap ${className}`}>
        {showIcon && <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />}
        <span>Claim Rejected</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold text-review whitespace-nowrap ${className}`}>
      {showIcon && <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />}
      <span>Human Review Required</span>
    </span>
  );
}

export function EvidenceStatusText({ status }: { status: EvidenceStatus }) {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 text-supported font-medium whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Verified</span>
      </span>
    );
  }
  if (status === 'Conflicting') {
    return (
      <span className="inline-flex items-center gap-1 text-rejected font-medium whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Conflicting</span>
      </span>
    );
  }
  if (status === 'Missing') {
    return (
      <span className="inline-flex items-center gap-1 text-ink-muted font-medium whitespace-nowrap">
        <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Missing</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-review font-medium whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Unverified</span>
    </span>
  );
}
