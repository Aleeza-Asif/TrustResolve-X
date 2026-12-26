import { useState } from 'react';
import { Search } from 'lucide-react';
import type { DatasetBundle, InvestigationCase } from '../shared/types.ts';
import { EvidenceStatusText, formatCurrency } from './StatusText.tsx';

interface EvidenceCenterViewProps {
  datasets: DatasetBundle;
  activeCase: InvestigationCase | null;
}

type EvidenceTab =
  | 'case_evidence'
  | 'offers'
  | 'transactions'
  | 'bills'
  | 'disputes'
  | 'fraud'
  | 'customers';

export function EvidenceCenterView({
  datasets,
  activeCase,
}: EvidenceCenterViewProps) {
  const [tab, setTab] = useState<EvidenceTab>('case_evidence');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const tabs: Array<{ id: EvidenceTab; label: string; count: number }> = [
    { id: 'case_evidence', label: 'Active Case Evidence', count: activeCase?.evidenceItems.length || 0 },
    { id: 'offers', label: 'Offers', count: datasets.offers.length },
    { id: 'transactions', label: 'Transactions', count: datasets.transactions.length },
    { id: 'bills', label: 'Merchant Bills', count: datasets.bills.length },
    { id: 'disputes', label: 'Prior Disputes', count: datasets.priorDisputes.length },
    { id: 'fraud', label: 'Fraud Indicators', count: datasets.fraudIndicators.length },
    { id: 'customers', label: 'Customers', count: datasets.customers.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Evidence Intelligence Center
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Explore traceable evidence records collected across independent structured datasets. Missing and conflicting records are explicitly labeled and never invented.
          </p>
        </div>
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by ID, code, or text..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
        </div>
      </div>

      {/* Segmented filter tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-subtle rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            {t.label} <span className="font-mono text-ink-muted ml-1">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Source Coverage Strip for Active Case */}
      {tab === 'case_evidence' && activeCase && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface border border-hairline rounded-lg p-5 text-xs">
          <div>
            <div className="font-semibold text-ink mb-1.5">Independent Sources Checked ({activeCase.id})</div>
            <ul className="space-y-1 text-ink-secondary font-mono">
              {activeCase.independentSourcesChecked.map((s) => (
                <li key={s}>· {s}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-semibold text-ink mb-1.5">Unavailable / Missing Sources</div>
            {activeCase.sourcesUnavailable.length === 0 ? (
              <div className="text-supported">All targeted sources returned matching records.</div>
            ) : (
              <ul className="space-y-1 text-review font-mono">
                {activeCase.sourcesUnavailable.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'case_evidence' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6 whitespace-nowrap">Source ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Repository</th>
                  <th className="py-3 px-4 whitespace-nowrap">Evidence Item</th>
                  <th className="py-3 px-4 whitespace-nowrap">Classification</th>
                  <th className="py-3 px-6 whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {(activeCase?.evidenceItems || [])
                  .filter((e) => !q || `${e.sourceId} ${e.sourceType} ${e.label} ${e.value} ${e.details}`.toLowerCase().includes(q))
                  .map((item) => (
                    <tr key={item.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono font-medium text-ink whitespace-nowrap">{item.sourceId}</td>
                      <td className="py-3 px-4 text-ink-secondary whitespace-nowrap">
                        {item.sourceType}
                        {item.independentSource && <span className="text-ink-muted"> · Independent</span>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink">{item.label}</div>
                        <div className="font-mono text-ink-muted">{item.value}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <EvidenceStatusText status={item.status} />
                      </td>
                      <td className="py-3 px-6 text-ink-secondary min-w-[260px]">{item.details}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {tab === 'offers' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6">Offer ID / Code</th>
                  <th className="py-3 px-4">Title &amp; Merchant</th>
                  <th className="py-3 px-4 text-right">Min Spend</th>
                  <th className="py-3 px-4">Valid Window</th>
                  <th className="py-3 px-6">Channels / Limit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {datasets.offers
                  .filter((o) => !q || `${o.id} ${o.code} ${o.title} ${o.merchantName}`.toLowerCase().includes(q))
                  .map((o) => (
                    <tr key={o.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono font-medium text-ink whitespace-nowrap">
                        {o.id} · {o.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink">{o.title}</div>
                        <div className="text-ink-muted">{o.merchantName} · {o.eligibleCategories.join(', ')}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink whitespace-nowrap">
                        {formatCurrency(o.minSpend)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                        {o.validFrom} → {o.validUntil}
                      </td>
                      <td className="py-3 px-6 text-ink-secondary whitespace-nowrap">
                        {o.eligibleChannels.join(', ')} · max {o.maxClaimsPerCustomer}/customer
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {tab === 'transactions' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6">Transaction ID</th>
                  <th className="py-3 px-4">Order Ref / Customer</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Eligible</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6">Date / Channel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {datasets.transactions
                  .filter((t) => !q || `${t.id} ${t.orderReference} ${t.customerId} ${t.paymentStatus}`.toLowerCase().includes(q))
                  .map((t) => (
                    <tr key={t.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono font-medium text-ink whitespace-nowrap">{t.id}</td>
                      <td className="py-3 px-4 font-mono text-ink-secondary whitespace-nowrap">
                        {t.orderReference} · {t.customerId}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink whitespace-nowrap">{formatCurrency(t.amount)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink-secondary whitespace-nowrap">{formatCurrency(t.eligibleAmount)}</td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-ink">{t.paymentStatus}</td>
                      <td className="py-3 px-6 font-mono text-ink-muted whitespace-nowrap">
                        {t.date} · {t.channel}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {tab === 'bills' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6">Bill ID / Invoice</th>
                  <th className="py-3 px-4">Fingerprint Hash</th>
                  <th className="py-3 px-4 text-right">Billed</th>
                  <th className="py-3 px-4 text-right">Discount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {datasets.bills
                  .filter((b) => !q || `${b.id} ${b.invoiceNumber} ${b.billFingerprint} ${b.lineItemSummary}`.toLowerCase().includes(q))
                  .map((b) => (
                    <tr key={b.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono whitespace-nowrap">
                        <div className="font-medium text-ink">{b.id}</div>
                        <div className="text-ink-muted">{b.invoiceNumber}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">{b.billFingerprint}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink whitespace-nowrap">{formatCurrency(b.billedAmount)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink-secondary whitespace-nowrap">{formatCurrency(b.discountGranted)}</td>
                      <td className="py-3 px-4 font-medium text-ink whitespace-nowrap">{b.status}</td>
                      <td className="py-3 px-6 text-ink-secondary min-w-[220px]">{b.lineItemSummary}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {tab === 'disputes' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6">Dispute ID</th>
                  <th className="py-3 px-4">Customer / Offer</th>
                  <th className="py-3 px-4">Invoice / Hash</th>
                  <th className="py-3 px-4">Outcome</th>
                  <th className="py-3 px-6">Date / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {datasets.priorDisputes
                  .filter((d) => !q || `${d.id} ${d.customerId} ${d.offerCode} ${d.invoiceNumber || ''}`.toLowerCase().includes(q))
                  .map((d) => (
                    <tr key={d.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono font-medium text-ink whitespace-nowrap">{d.id}</td>
                      <td className="py-3 px-4 font-mono text-ink-secondary whitespace-nowrap">{d.customerId} · {d.offerCode}</td>
                      <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">{d.invoiceNumber || '—'} · {d.billFingerprint || '—'}</td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-ink">{d.outcome}</td>
                      <td className="py-3 px-6 text-ink-secondary">{d.date} · {d.reason}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {tab === 'fraud' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6">Indicator ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Customers</th>
                  <th className="py-3 px-6">Description &amp; Fairness Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {datasets.fraudIndicators
                  .filter((f) => !q || `${f.id} ${f.type} ${f.description}`.toLowerCase().includes(q))
                  .map((f) => (
                    <tr key={f.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono font-medium text-ink whitespace-nowrap">{f.id}</td>
                      <td className="py-3 px-4 font-mono text-ink-secondary whitespace-nowrap">{f.type}</td>
                      <td className={`py-3 px-4 font-semibold whitespace-nowrap ${f.severity === 'High' ? 'text-rejected' : f.severity === 'Medium' ? 'text-review' : 'text-supported'}`}>
                        {f.severity}
                      </td>
                      <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">{f.relatedCustomerIds.join(', ')}</td>
                      <td className="py-3 px-6 text-ink-secondary">
                        <div>{f.description}</div>
                        {f.fairnessNote && <div className="mt-1 text-supported font-medium">{f.fairnessNote}</div>}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {tab === 'customers' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                  <th className="py-3 px-6">Customer ID</th>
                  <th className="py-3 px-4">Name / Email</th>
                  <th className="py-3 px-4">Household</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-6">Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs">
                {datasets.customers
                  .filter((c) => !q || `${c.id} ${c.name} ${c.email} ${c.householdId || ''} ${c.address}`.toLowerCase().includes(q))
                  .map((c) => (
                    <tr key={c.id} className="hover:bg-canvas">
                      <td className="py-3 px-6 font-mono font-medium text-ink whitespace-nowrap">{c.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink">{c.name}</div>
                        <div className="text-ink-muted">{c.email}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-ink-secondary whitespace-nowrap">{c.householdId || 'Independent'}</td>
                      <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap">{c.phone}</td>
                      <td className="py-3 px-6 text-ink-secondary">{c.address}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
