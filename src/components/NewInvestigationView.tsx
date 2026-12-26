import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { DatasetBundle, InvestigationCase, NewInvestigationInput } from '../shared/types.ts';

interface NewInvestigationViewProps {
  datasets: DatasetBundle;
  onCreated: (inv: InvestigationCase) => void;
}

const PRESET_SCENARIOS: Array<{
  label: string;
  hint: string;
  data: NewInvestigationInput;
}> = [
  {
    label: 'Valid Claim',
    hint: 'Matching ledger & bill',
    data: {
      customerId: 'CUST-201',
      merchantId: 'MER-101',
      offerCode: 'TECH25',
      claimedOrderRef: 'ORD-NG-9012',
      claimedTransactionId: 'TXN-88401',
      claimedBillId: 'BILL-5011',
      claimedAmount: 214,
      claimedDate: '2026-12-18',
      expectedBenefit: 25,
      channelClaimed: 'online',
      subject: 'TECH25 discount did not apply at checkout',
      message: 'I purchased headphones from Northgate Electronics online on Dec 18, 2026 for $214 ($196 eligible pre-tax) using TECH25. The $25 discount was never deducted from my bill.',
    },
  },
  {
    label: 'Honest Family Member',
    hint: 'Shared home address & phone',
    data: {
      customerId: 'CUST-202',
      merchantId: 'MER-101',
      offerCode: 'TECH25',
      claimedOrderRef: 'ORD-NG-9088',
      claimedTransactionId: 'TXN-88402',
      claimedBillId: 'BILL-5012',
      claimedAmount: 188.5,
      claimedDate: '2026-12-20',
      expectedBenefit: 25,
      channelClaimed: 'app',
      subject: 'Missing TECH25 credit on separate household order',
      message: 'I live at the same address and share a landline with my sister Maya, who also used TECH25. My purchase was on my own account, card, and invoice INV-NG-2026-9088 for a mechanical keyboard.',
    },
  },
  {
    label: 'Reused Bill Attempt',
    hint: 'Matches prior settled hash',
    data: {
      customerId: 'CUST-203',
      merchantId: 'MER-101',
      offerCode: 'TECH25',
      claimedOrderRef: 'ORD-NG-9140',
      claimedTransactionId: 'TXN-88403',
      claimedBillId: 'BILL-5013',
      claimedAmount: 245,
      claimedDate: '2026-12-19',
      expectedBenefit: 25,
      channelClaimed: 'online',
      subject: 'Missing $25 rebate on USB-C dock invoice',
      message: 'Please credit $25 for my Northgate order totaling $245. I am submitting invoice INV-NG-2026-8804 as proof of purchase.',
    },
  },
  {
    label: 'Missing Merchant Bill',
    hint: 'Routes to Human Review',
    data: {
      customerId: 'CUST-209',
      merchantId: 'MER-104',
      offerCode: 'STYLE20',
      claimedOrderRef: 'ORD-CA-5601',
      claimedTransactionId: 'TXN-88409',
      claimedBillId: '',
      claimedAmount: 175,
      claimedDate: '2026-12-21',
      expectedBenefit: 32,
      channelClaimed: 'app',
      subject: 'App exclusive 20% credit missing, invoice delayed',
      message: 'I completed an outerwear order in the Crestline mobile app for $175 on Dec 21. My card charge settled, but the merchant invoice has not appeared yet.',
    },
  },
];

export function NewInvestigationView({
  datasets,
  onCreated,
}: NewInvestigationViewProps) {
  const [form, setForm] = useState<NewInvestigationInput>(PRESET_SCENARIOS[0].data);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createInvestigation({
        ...form,
        claimedAmount: Number(form.claimedAmount),
        expectedBenefit: Number(form.expectedBenefit),
        claimedBillId: form.claimedBillId?.trim() || undefined,
        claimedTransactionId: form.claimedTransactionId?.trim() || undefined,
        claimedOrderRef: form.claimedOrderRef?.trim() || undefined,
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to launch investigation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          New Dispute Investigation
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Submit a customer promotional offer dispute to trigger the 7-agent investigation workflow across independent transaction, billing, offer, history, and fraud datasets.
        </p>
      </div>

      {/* Quick-load realistic scenarios */}
      <div className="bg-surface border border-hairline rounded-lg p-5">
        <div className="text-xs font-medium text-ink-muted mb-3">Load Sample Scenario</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESET_SCENARIOS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setForm(preset.data);
                setError(null);
              }}
              className="text-left p-3 border border-hairline rounded-md hover:border-accent hover:bg-accent-soft transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-ink">{preset.label}</div>
              <div className="mt-0.5 text-xs text-ink-muted">{preset.hint}</div>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
        {error && (
          <div className="p-3 text-sm text-rejected bg-rejected-soft border border-rejected/20 rounded-md">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Customer Account</span>
            <select
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              required
            >
              {datasets.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id}{c.householdId ? ` · ${c.householdId}` : ''})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Merchant</span>
            <select
              value={form.merchantId}
              onChange={(e) => setForm({ ...form, merchantId: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              required
            >
              {datasets.merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Promotional Offer Code</span>
            <input
              type="text"
              list="offer-codes"
              value={form.offerCode}
              onChange={(e) => setForm({ ...form, offerCode: e.target.value.toUpperCase() })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              placeholder="TECH25"
              required
            />
            <datalist id="offer-codes">
              {datasets.offers.map((o) => (
                <option key={o.id} value={o.code}>
                  {o.title}
                </option>
              ))}
            </datalist>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Purchase Channel</span>
            <select
              value={form.channelClaimed}
              onChange={(e) =>
                setForm({ ...form, channelClaimed: e.target.value as 'online' | 'in_store' | 'app' })
              }
              className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
            >
              <option value="online">Online Web</option>
              <option value="app">Mobile App</option>
              <option value="in_store">In-Store POS</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Transaction Ledger ID (optional)</span>
            <select
              value={form.claimedTransactionId || ''}
              onChange={(e) => setForm({ ...form, claimedTransactionId: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
            >
              <option value="">None / Missing from ledger</option>
              {datasets.transactions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · ${t.amount.toFixed(2)} · {t.paymentStatus}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Merchant Bill ID (optional)</span>
            <select
              value={form.claimedBillId || ''}
              onChange={(e) => setForm({ ...form, claimedBillId: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
            >
              <option value="">None / Missing bill</option>
              {datasets.bills.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} ({b.invoiceNumber}) · ${b.billedAmount.toFixed(2)}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Claimed Order Total ($)</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.claimedAmount}
              onChange={(e) => setForm({ ...form, claimedAmount: Number(e.target.value) })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Expected Promo Benefit ($)</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.expectedBenefit}
              onChange={(e) => setForm({ ...form, expectedBenefit: Number(e.target.value) })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Purchase Date</span>
            <input
              type="date"
              value={form.claimedDate}
              onChange={(e) => setForm({ ...form, claimedDate: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink-secondary">Order Reference (optional)</span>
            <input
              type="text"
              value={form.claimedOrderRef || ''}
              onChange={(e) => setForm({ ...form, claimedOrderRef: e.target.value })}
              className="mt-1.5 w-full px-3 py-2 text-sm font-mono bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
              placeholder="ORD-..."
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-ink-secondary">Dispute Subject</span>
          <input
            type="text"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
            required
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-ink-secondary">Customer Complaint Message</span>
          <textarea
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-accent/30"
            required
          />
        </label>

        <div className="pt-2 flex items-center justify-between gap-4 border-t border-hairline">
          <span className="text-xs text-ink-muted">
            Executes server-side Gemini intake &amp; explanation paired with deterministic rule verification.
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Running Investigation...' : 'Start Investigation'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
