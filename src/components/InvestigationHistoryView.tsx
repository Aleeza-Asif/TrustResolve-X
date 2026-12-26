import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { DecisionOutcome, InvestigationCase } from '../shared/types.ts';
import { OutcomeLabel, formatCurrency, formatShortDate } from './StatusText.tsx';

interface InvestigationHistoryViewProps {
  investigations: InvestigationCase[];
  onSelectCase: (id: string) => void;
}

export function InvestigationHistoryView({
  investigations,
  onSelectCase,
}: InvestigationHistoryViewProps) {
  const [filter, setFilter] = useState<'ALL' | DecisionOutcome>('ALL');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = investigations.filter((inv) => {
    if (filter !== 'ALL' && inv.decision.outcome !== filter) return false;
    if (!q) return true;
    return `${inv.id} ${inv.title} ${inv.customer.name} ${inv.merchant.name} ${inv.complaint.offerCodeClaimed} ${inv.categoryTag}`
      .toLowerCase()
      .includes(q);
  });

  const filters: Array<{ id: 'ALL' | DecisionOutcome; label: string }> = [
    { id: 'ALL', label: 'All Cases' },
    { id: 'CLAIM SUPPORTED', label: 'Supported' },
    { id: 'HUMAN REVIEW REQUIRED', label: 'Human Review' },
    { id: 'CLAIM REJECTED', label: 'Rejected' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Investigation History &amp; Audit Ledger
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Complete searchable record of every investigated case, version changes from adaptive re-investigations, and preserved decision snapshots.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-subtle rounded-lg w-fit">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === f.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search case, customer, offer..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
        </div>
      </div>

      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                <th className="py-3 px-6 whitespace-nowrap">Case / Ver.</th>
                <th className="py-3 px-4 whitespace-nowrap">Title &amp; Customer</th>
                <th className="py-3 px-4 whitespace-nowrap">Offer / Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Claim</th>
                <th className="py-3 px-4 whitespace-nowrap">Outcome</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Audit Entries</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ink-muted">
                    No investigations match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => onSelectCase(inv.id)}
                    className="hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-mono whitespace-nowrap">
                      <div className="font-semibold text-ink">{inv.id}</div>
                      <div className="text-ink-muted">v{inv.version} · {formatShortDate(inv.updatedAt)}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <div className="font-medium text-ink truncate">{inv.title}</div>
                      <div className="text-ink-muted">{inv.customer.name} · {inv.merchant.name}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-ink">{inv.complaint.offerCodeClaimed}</div>
                      <div className="text-ink-muted">{inv.status}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-ink whitespace-nowrap">
                      {formatCurrency(inv.complaint.expectedBenefit)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <OutcomeLabel outcome={inv.decision.outcome} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                      {inv.auditHistory.length}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCase(inv.id);
                        }}
                        className="inline-flex items-center gap-1 font-medium text-accent hover:underline cursor-pointer"
                      >
                        <span>View</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
