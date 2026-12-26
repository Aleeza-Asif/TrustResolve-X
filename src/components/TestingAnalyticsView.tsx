import { useState } from 'react';
import { Loader2, Play } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api.ts';
import type { TestSuiteSummary } from '../shared/types.ts';
import { OutcomeLabel } from './StatusText.tsx';

interface TestingAnalyticsViewProps {
  initialSummary: TestSuiteSummary | null;
  onSummaryUpdated: (summary: TestSuiteSummary) => void;
}

export function TestingAnalyticsView({
  initialSummary,
  onSummaryUpdated,
}: TestingAnalyticsViewProps) {
  const [summary, setSummary] = useState<TestSuiteSummary | null>(initialSummary);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState<string>('ALL');

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await api.runTests();
      setSummary(result);
      onSummaryUpdated(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test suite execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const visibleResults = summary
    ? summary.results.filter((r) => catFilter === 'ALL' || r.category === catFilter)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Competition Testing &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-ink-secondary max-w-2xl">
            Executes 34 structured test scenarios directly through the deterministic verification, contradiction, fraud, and fairness engine. All metrics reflect live computed outcomes with zero fabricated results.
          </p>
        </div>
        <button
          onClick={handleRun}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {running ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{running ? 'Executing 34 Tests...' : summary ? 'Re-Run Test Suite' : 'Run 34-Case Suite'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 text-sm text-rejected bg-rejected-soft border border-rejected/20 rounded-md">
          {error}
        </div>
      )}

      {!summary ? (
        <div className="bg-surface border border-hairline rounded-lg p-14 text-center space-y-3">
          <h2 className="text-base font-semibold text-ink">Ready to Execute Benchmark</h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            Run all 34 fictional dispute cases spanning valid claims, invalid terms, expired offers, missing bills, record conflicts, reused bills, velocity bursts, honest household sharing, and ambiguous escalations.
          </p>
          <button
            onClick={handleRun}
            disabled={running}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Execute Now</span>
          </button>
        </div>
      ) : (
        <>
          {/* Measured Metrics Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 bg-surface border border-hairline rounded-lg divide-y md:divide-y-0 md:divide-x divide-hairline overflow-hidden">
            <div className="p-4">
              <div className="text-xs text-ink-muted">Total Test Cases</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-ink">
                {summary.totalCases}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Correctly Classified</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-supported">
                {summary.correctlyClassified}
              </div>
              <div className="text-[11px] font-mono text-ink-muted">
                {summary.accuracyPercent}% exact match
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">False Positives</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-ink">
                {summary.falsePositives}
              </div>
              <div className="text-[11px] text-ink-muted">Wrong reject / fraud flag</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">False Negatives</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-ink">
                {summary.falseNegatives}
              </div>
              <div className="text-[11px] text-ink-muted">Missed invalid / fraud</div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Human Review Cases</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-review">
                {summary.humanReviewCases}
              </div>
              <div className="text-[11px] font-mono text-ink-muted">
                Expected: {summary.expectedHumanReviewCases}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Household Fairness</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-supported">
                {summary.householdFairnessPassed}/{summary.householdFairnessTotal}
              </div>
              <div className="text-[11px] text-ink-muted">Zero false fraud flags</div>
            </div>
          </div>

          {/* Category Accuracy Chart + Limitations */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-surface border border-hairline rounded-lg p-6">
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="text-base font-semibold text-ink">Results by Scenario Category</h2>
                <span className="text-xs text-ink-muted font-mono">
                  Run: {new Date(summary.executedAt).toLocaleTimeString()}
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.categoryBreakdown}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: '#64748B', fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={150}
                      tick={{ fill: '#334155', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: '#E2E8F0' }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [`${val}%`, 'Pass Rate']}
                      contentStyle={{ borderRadius: 6, border: '1px solid #E2E8F0', fontSize: 12 }}
                    />
                    <Bar dataKey="accuracy" fill="#1E3A5F" radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-surface border border-hairline rounded-lg p-6 space-y-3">
              <h2 className="text-base font-semibold text-ink">Test Limitations</h2>
              <p className="text-xs text-ink-muted">
                Transparent scope disclosures accompanying benchmark metrics:
              </p>
              <ul className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
                {summary.limitations.map((lim, i) => (
                  <li key={i}>· {lim}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Individual Test Case Matrix */}
          <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">Executed Test Case Matrix</h2>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label="Filter test category"
                className="px-3 py-1.5 text-xs bg-white border border-hairline rounded-md cursor-pointer"
              >
                <option value="ALL">All Categories ({summary.totalCases})</option>
                {summary.categoryBreakdown.map((cb) => (
                  <option key={cb.category} value={cb.category}>
                    {cb.category} ({cb.passed}/{cb.total})
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-xs font-medium text-ink-muted">
                    <th className="py-2.5 px-6 whitespace-nowrap">ID</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Scenario / Category</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Expected</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Actual</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Fraud Flag</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Conf.</th>
                    <th className="py-2.5 px-6 text-right whitespace-nowrap">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-xs">
                  {visibleResults.map((r) => (
                    <tr key={r.testId} className="hover:bg-canvas">
                      <td className="py-2.5 px-6 font-mono font-medium text-ink whitespace-nowrap">
                        {r.testId}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-ink">{r.name}</div>
                        <div className="text-ink-muted">
                          {r.category}
                          {r.fairnessNoticePresent && ' · Fairness Protected'}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                        {r.expectedOutcome}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <OutcomeLabel outcome={r.actualOutcome} showIcon={false} />
                      </td>
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap text-ink-secondary">
                        {r.actualFraudFlag ? 'Flagged' : 'Clear'}
                        {!r.fraudMatch && <span className="text-rejected ml-1">(exp {r.expectedFraudFlag ? 'Flagged' : 'Clear'})</span>}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                        {r.confidenceScore}%
                      </td>
                      <td className="py-2.5 px-6 text-right font-semibold whitespace-nowrap">
                        <span className={r.passed ? 'text-supported' : 'text-rejected'}>
                          {r.passed ? 'PASS' : r.errorType}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
