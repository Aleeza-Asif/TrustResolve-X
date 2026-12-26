import {
  ArrowRight,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OverviewStats } from '../lib/api.ts';
import type { InvestigationCase } from '../shared/types.ts';
import { OutcomeLabel, formatCurrency } from './StatusText.tsx';

interface OverviewDashboardProps {
  overview: OverviewStats;
  investigations: InvestigationCase[];
  onSelectCase: (id: string) => void;
  onNavigate: (view: string) => void;
}

export function OverviewDashboard({
  overview,
  investigations,
  onSelectCase,
  onNavigate,
}: OverviewDashboardProps) {
  const outcomeData = [
    { name: 'Supported', count: overview.supported, fill: '#15803D' },
    { name: 'Human Review', count: overview.reviewRequired, fill: '#B45309' },
    { name: 'Rejected', count: overview.rejected, fill: '#B91C1C' },
  ];

  const sourceVolumeData = [
    { name: 'Offers', count: overview.datasetCounts.offers },
    { name: 'Txns', count: overview.datasetCounts.transactions },
    { name: 'Bills', count: overview.datasetCounts.bills },
    { name: 'Prior', count: overview.datasetCounts.priorDisputes },
    { name: 'Signals', count: overview.datasetCounts.fraudIndicators },
  ];

  const kpis = [
    {
      label: 'Total Investigations',
      value: overview.totalInvestigations,
      note: `${overview.reopenedCount} reopened`,
    },
    {
      label: 'Claim Supported',
      value: overview.supported,
      note: `${overview.fairnessProtected} fairness-protected`,
      tone: 'text-supported',
    },
    {
      label: 'Human Review Queue',
      value: overview.pendingHumanReviews,
      note: `${overview.reviewRequired} escalated total`,
      tone: 'text-review',
    },
    {
      label: 'Claim Rejected',
      value: overview.rejected,
      note: `${overview.fraudFlagged} reused/fraud flagged`,
      tone: 'text-rejected',
    },
    {
      label: 'Mean Evidence Confidence',
      value: `${overview.avgConfidence}%`,
      note: 'Derived from source checks',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Investigation Overview
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary max-w-2xl">
            Multi-agent promotional dispute investigation combining independent source verification, deterministic eligibility checks, fraud pattern screening, and household fairness safeguards.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('testing')}
            className="px-4 py-2 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Run 34-Case Test Suite
          </button>
          <button
            onClick={() => onNavigate('new')}
            className="px-4 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Investigation
          </button>
        </div>
      </div>

      {/* KPI Strip — flat surface separated by hairlines */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 bg-surface border border-hairline rounded-lg divide-y md:divide-y-0 md:divide-x divide-hairline overflow-hidden">
        {kpis.map((item) => (
          <div key={item.label} className="p-5">
            <div className="text-xs font-medium text-ink-muted">{item.label}</div>
            <div className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${item.tone || 'text-ink'}`}>
              {item.value}
            </div>
            <div className="mt-1 text-xs text-ink-secondary">{item.note}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-surface border border-hairline rounded-lg p-6 flex flex-col">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-base font-semibold text-ink">Decision Outcome Distribution</h2>
            <span className="text-xs text-ink-muted font-mono tabular-nums">
              {overview.totalInvestigations} cases
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outcomeData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: 6, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56}>
                  {outcomeData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface border border-hairline rounded-lg p-6 flex flex-col">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-base font-semibold text-ink">Connected Evidence Repositories</h2>
            <button
              onClick={() => onNavigate('evidence')}
              className="text-xs font-medium text-accent hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Center
            </button>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceVolumeData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: 6, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#1E3A5F" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Safeguards Summary (horizontal flat columns, no thick left borders) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface border border-hairline rounded-lg p-6 flex items-start gap-4">
          <Scale className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink">Shared Household Fairness Guardrail</h3>
            <p className="mt-1 text-sm text-ink-secondary leading-relaxed">
              Customers sharing an address or phone number are never automatically flagged as fraudulent. Independent bills, transactions, and cards are verified individually.
            </p>
            <div className="mt-2 text-xs text-ink-muted font-mono tabular-nums">
              {overview.fairnessProtected} active case(s) protected under policy
            </div>
          </div>
        </div>

        <div className="bg-surface border border-hairline rounded-lg p-6 flex items-start gap-4">
          <ShieldAlert className="w-5 h-5 text-review shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink">Uncertainty &amp; Missing Evidence Safeguard</h3>
            <p className="mt-1 text-sm text-ink-secondary leading-relaxed">
              Cases with missing merchant bills, unverified promo codes, or conflicting source records are routed to Human Review instead of being automatically rejected.
            </p>
            <div className="mt-2 text-xs text-ink-muted font-mono tabular-nums">
              {overview.pendingHumanReviews} case(s) currently awaiting human decision
            </div>
          </div>
        </div>
      </div>

      {/* Active Investigations Table */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-ink">Recent Investigations</h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-accent hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View All History
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                <th className="py-3 px-6 whitespace-nowrap">Case ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Dispute &amp; Scenario</th>
                <th className="py-3 px-4 whitespace-nowrap">Customer / Offer</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Claim</th>
                <th className="py-3 px-4 whitespace-nowrap">Outcome</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Confidence</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-sm">
              {investigations.slice(0, 8).map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => onSelectCase(inv.id)}
                  className="hover:bg-canvas transition-colors cursor-pointer"
                >
                  <td className="py-3 px-6 font-mono text-xs text-ink font-medium whitespace-nowrap tabular-nums">
                    {inv.id}
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <div className="font-medium text-ink truncate">{inv.title}</div>
                    <div className="text-xs text-ink-muted truncate">
                      {inv.categoryTag}
                      {inv.fairnessNotices.length > 0 && ' · Fairness Protected'}
                      {inv.isFraudFlagged && ' · Fraud Signal'}
                      {inv.reopenedCount > 0 && ` · Reopened v${inv.version}`}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="text-ink">{inv.customer.name}</div>
                    <div className="text-xs text-ink-muted font-mono">
                      {inv.complaint.offerCodeClaimed} · {inv.merchant.name}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-ink whitespace-nowrap">
                    {formatCurrency(inv.complaint.expectedBenefit)}
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <OutcomeLabel outcome={inv.decision.outcome} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-ink-secondary whitespace-nowrap">
                    {inv.decision.confidenceScore}%
                  </td>
                  <td className="py-3 px-6 text-right whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCase(inv.id);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
