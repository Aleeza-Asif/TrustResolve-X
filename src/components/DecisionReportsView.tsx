import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { InvestigationCase } from '../shared/types.ts';
import { OutcomeLabel, formatCurrency, formatShortDate } from './StatusText.tsx';

interface DecisionReportsViewProps {
  investigations: InvestigationCase[];
  activeCase: InvestigationCase | null;
  onSelectCase: (id: string) => void;
}

export function DecisionReportsView({
  investigations,
  activeCase,
  onSelectCase,
}: DecisionReportsViewProps) {
  const [copied, setCopied] = useState(false);

  if (!activeCase) {
    return (
      <div className="bg-surface border border-hairline rounded-lg p-12 text-center text-sm text-ink-secondary">
        No case selected.
      </div>
    );
  }

  const r = activeCase.decision;

  const handleCopySummary = async () => {
    const text = [
      `TrustResolve X — Decision Report (${activeCase.id})`,
      `Outcome: ${r.outcome} (${r.confidenceScore}% confidence — ${r.confidenceLevel})`,
      `Customer: ${activeCase.customer.name} | Merchant: ${activeCase.merchant.name} | Offer: ${activeCase.complaint.offerCodeClaimed}`,
      ``,
      `Summary: ${r.investigationSummary}`,
      ``,
      `Explanation: ${r.decisionExplanation}`,
      ``,
      `Recommended Next Action: ${r.recommendedNextAction}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeCase, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCase.id}-decision-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Explainable Decision Report
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Complete audit-grade decision dossier grounded strictly in checked evidence sources and deterministic verification rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={activeCase.id}
            onChange={(e) => onSelectCase(e.target.value)}
            aria-label="Select report case"
            className="px-3 py-2 text-xs font-mono bg-surface border border-hairline rounded-md cursor-pointer"
          >
            {investigations.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.id} — {inv.customer.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-surface-subtle whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-supported" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Report Document */}
      <article className="bg-surface border border-hairline rounded-lg divide-y divide-hairline">
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-ink-muted">
              {activeCase.id} · Version {activeCase.version} · Decided {formatShortDate(r.decidedAt)}
            </div>
            <h2 className="text-xl font-semibold text-ink">{activeCase.title}</h2>
            <div className="text-xs text-ink-secondary">
              {activeCase.customer.name} ({activeCase.customer.id}) · {activeCase.merchant.name} · Offer{' '}
              <span className="font-mono text-ink">{activeCase.complaint.offerCodeClaimed}</span> · Benefit{' '}
              <span className="font-mono tabular-nums text-ink">{formatCurrency(activeCase.complaint.expectedBenefit)}</span>
            </div>
          </div>
          <div className="md:text-right shrink-0 space-y-1">
            <OutcomeLabel outcome={r.outcome} />
            <div className="text-sm font-mono tabular-nums text-ink">
              {r.confidenceScore}% ({r.confidenceLevel} Confidence)
            </div>
            <div className="text-[11px] text-ink-muted max-w-xs">{r.confidenceBasis}</div>
          </div>
        </div>

        <section className="p-6 sm:p-8 space-y-2">
          <h3 className="text-xs font-semibold text-ink-muted">01. Investigation Summary</h3>
          <p className="text-sm text-ink leading-relaxed">{r.investigationSummary}</p>
        </section>

        <section className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-supported">02. Supporting Evidence</h3>
            {r.supportingEvidence.length === 0 ? (
              <p className="text-xs text-ink-muted">No supporting checks recorded.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                {r.supportingEvidence.map((item, i) => (
                  <li key={i}>· {item}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-rejected">03. Contradicting Evidence</h3>
            {r.contradictingEvidence.length === 0 ? (
              <p className="text-xs text-ink-muted">No contradictions or rule failures detected.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                {r.contradictingEvidence.map((item, i) => (
                  <li key={i}>· {item}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-review">04. Missing Information</h3>
            {r.missingInformation.length === 0 ? (
              <p className="text-xs text-ink-muted">All required evidence sources retrieved.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                {r.missingInformation.map((item, i) => (
                  <li key={i}>· {item}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="p-6 sm:p-8 space-y-3">
          <h3 className="text-xs font-semibold text-ink-muted">05. Verification Results</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-xs">
            {r.verificationHighlights.map((line, i) => (
              <div key={i} className="text-ink-secondary font-mono">
                · {line}
              </div>
            ))}
          </div>
        </section>

        <section className="p-6 sm:p-8 space-y-2">
          <h3 className="text-xs font-semibold text-ink-muted">06. Decision Explanation</h3>
          <p className="text-sm text-ink-secondary leading-relaxed">{r.decisionExplanation}</p>
        </section>

        <section className="p-6 sm:p-8 bg-canvas/50 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-ink-muted">07. Recommended Next Action</h3>
            <p className="text-sm font-medium text-ink">{r.recommendedNextAction}</p>
          </div>
          <div className="text-xs text-ink-muted font-mono shrink-0">
            Sources Checked: {activeCase.independentSourcesChecked.length}
          </div>
        </section>
      </article>
    </div>
  );
}
