import { AlertTriangle, CheckCircle2, Flag } from 'lucide-react';
import type { InvestigationCase } from '../shared/types.ts';

interface MultiAgentActivityViewProps {
  investigations: InvestigationCase[];
  activeCase: InvestigationCase | null;
  onSelectCase: (id: string) => void;
}

export function MultiAgentActivityView({
  investigations,
  activeCase,
  onSelectCase,
}: MultiAgentActivityViewProps) {
  if (!activeCase) {
    return (
      <div className="bg-surface border border-hairline rounded-lg p-12 text-center text-sm text-ink-secondary">
        Select an investigation to inspect multi-agent execution logs.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Multi-Agent Activity Trace
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Coordinated 7-agent execution log showing exact deterministic checks, AI planning steps, inputs used, outputs generated, and traceable source identifiers.
          </p>
        </div>
        <select
          value={activeCase.id}
          onChange={(e) => onSelectCase(e.target.value)}
          aria-label="Select case"
          className="px-3 py-2 text-sm font-mono bg-surface border border-hairline rounded-md shrink-0 cursor-pointer"
        >
          {investigations.map((inv) => (
            <option key={inv.id} value={inv.id}>
              {inv.id} — {inv.customer.name}
            </option>
          ))}
        </select>
      </div>

      {/* Extracted Plan */}
      {activeCase.extractedPlan && (
        <div className="bg-surface border border-hairline rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">Complaint Analysis Plan</h2>
            <span className="text-xs text-ink-muted font-mono">
              Intake Mode: {activeCase.extractedPlan.aiStatus === 'live' ? 'Gemini AI' : 'Structured Fallback'}
            </span>
          </div>
          <p className="text-sm text-ink-secondary">{activeCase.extractedPlan.statedIssue}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-hairline">
            <div>
              <div className="text-xs font-semibold text-ink mb-2">Investigation Plan Steps</div>
              <ol className="space-y-1.5 text-xs text-ink-secondary list-decimal list-inside">
                {activeCase.extractedPlan.investigationPlan.map((step, i) => (
                  <li key={i} className="leading-relaxed">{step}</li>
                ))}
              </ol>
            </div>
            <div>
              <div className="text-xs font-semibold text-ink mb-2">Extracted Entities &amp; Uncertainties</div>
              <ul className="space-y-1 text-xs text-ink-secondary">
                {activeCase.extractedPlan.extractedEntities.map((ent, i) => (
                  <li key={i}>· {ent}</li>
                ))}
              </ul>
              {activeCase.extractedPlan.uncertainties.length > 0 && (
                <div className="mt-3 text-xs text-review space-y-1">
                  <div className="font-semibold">Flagged Uncertainties</div>
                  {activeCase.extractedPlan.uncertainties.map((u, i) => (
                    <div key={i}>· {u}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sequential 7-Agent Trace */}
      <div className="bg-surface border border-hairline rounded-lg divide-y divide-hairline overflow-hidden">
        {activeCase.agentLogs.map((agent, index) => {
          const Icon =
            agent.status === 'flagged'
              ? Flag
              : agent.status === 'warning'
                ? AlertTriangle
                : CheckCircle2;
          const tone =
            agent.status === 'flagged'
              ? 'text-rejected'
              : agent.status === 'warning'
                ? 'text-review'
                : 'text-supported';

          return (
            <div key={agent.agentId} className="p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div className="flex items-start gap-3">
                  <Icon className={`w-4 h-4 mt-1 shrink-0 ${tone}`} aria-hidden="true" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-ink-muted">
                        0{index + 1}.
                      </span>
                      <h3 className="text-sm font-semibold text-ink">{agent.agentName}</h3>
                      <span className="text-xs text-ink-muted">· {agent.mode}</span>
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">{agent.role}</p>
                  </div>
                </div>
                <div className="text-xs font-mono tabular-nums text-ink-muted shrink-0">
                  {agent.agentId} · {agent.durationMs} ms
                </div>
              </div>

              <div className="pl-7 text-sm text-ink leading-relaxed">{agent.summary}</div>

              {agent.aiError && (
                <div className="ml-7 text-xs text-review">
                  Note: {agent.aiError}
                </div>
              )}

              <div className="pl-7 grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
                <div>
                  <div className="font-medium text-ink-muted mb-1">Inputs Evaluated</div>
                  <div className="font-mono text-ink-secondary leading-relaxed">
                    {agent.inputsUsed.length > 0 ? agent.inputsUsed.join(' · ') : 'None'}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <div className="font-medium text-ink-muted mb-1">Key Outputs</div>
                  <ul className="space-y-0.5 text-ink-secondary">
                    {agent.outputs.slice(0, 5).map((out, i) => (
                      <li key={i}>· {out}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {agent.evidenceRefs.length > 0 && (
                <div className="pl-7 text-[11px] font-mono text-ink-muted">
                  Traceable Refs: {agent.evidenceRefs.join(', ')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
