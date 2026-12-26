import { useEffect, useState } from 'react';
import {
  Activity,
  Database,
  FileText,
  FlaskConical,
  GitBranch,
  History,
  LayoutDashboard,
  Menu,
  PlusCircle,
  SearchCode,
  UserCheck,
  X,
} from 'lucide-react';
import { DecisionReportsView } from './components/DecisionReportsView.tsx';
import { EvidenceCenterView } from './components/EvidenceCenterView.tsx';
import { EvidenceGraphView } from './components/EvidenceGraphView.tsx';
import { HumanReviewQueueView } from './components/HumanReviewQueueView.tsx';
import { InvestigationHistoryView } from './components/InvestigationHistoryView.tsx';
import { InvestigationWorkspace } from './components/InvestigationWorkspace.tsx';
import { MultiAgentActivityView } from './components/MultiAgentActivityView.tsx';
import { NewInvestigationView } from './components/NewInvestigationView.tsx';
import { OverviewDashboard } from './components/OverviewDashboard.tsx';
import { TestingAnalyticsView } from './components/TestingAnalyticsView.tsx';
import { api, type OverviewStats } from './lib/api.ts';
import type {
  DatasetBundle,
  InvestigationCase,
  TestSuiteSummary,
} from './shared/types.ts';

type NavView =
  | 'overview'
  | 'new'
  | 'workspace'
  | 'agents'
  | 'evidence'
  | 'graph'
  | 'reports'
  | 'review'
  | 'history'
  | 'testing';

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'new', label: 'New Investigation', icon: PlusCircle },
  { id: 'workspace', label: 'Investigation Workspace', icon: SearchCode },
  { id: 'agents', label: 'Multi-Agent Activity', icon: Activity },
  { id: 'evidence', label: 'Evidence Center', icon: Database },
  { id: 'graph', label: 'Evidence Graph', icon: GitBranch },
  { id: 'reports', label: 'Decision Reports', icon: FileText },
  { id: 'review', label: 'Human Review Queue', icon: UserCheck },
  { id: 'history', label: 'Investigation History', icon: History },
  { id: 'testing', label: 'Testing & Analytics', icon: FlaskConical },
];

export default function App() {
  const [view, setView] = useState<NavView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [datasets, setDatasets] = useState<DatasetBundle | null>(null);
  const [investigations, setInvestigations] = useState<InvestigationCase[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [testSummary, setTestSummary] = useState<TestSuiteSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      setLoadError(null);
      const [ov, ds, invs] = await Promise.all([
        api.getOverview(),
        api.getDatasets(),
        api.getInvestigations(),
      ]);
      setOverview(ov);
      setDatasets(ds);
      setInvestigations(invs);
      setSelectedCaseId((prev) =>
        prev && invs.some((c) => c.id === prev) ? prev : invs[0]?.id || ''
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to investigation backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const refreshOverview = async () => {
    try {
      const ov = await api.getOverview();
      setOverview(ov);
    } catch {
      // ignore transient refresh failure
    }
  };

  const activeCase =
    investigations.find((c) => c.id === selectedCaseId) || investigations[0] || null;

  const handleNavigate = (next: string) => {
    setView(next as NavView);
    setMobileMenuOpen(false);
  };

  const handleSelectCase = (id: string) => {
    setSelectedCaseId(id);
    setView('workspace');
    setMobileMenuOpen(false);
  };

  const handleCaseCreated = async (created: InvestigationCase) => {
    setInvestigations((prev) => [created, ...prev]);
    setSelectedCaseId(created.id);
    setView('workspace');
    await refreshOverview();
  };

  const handleCaseUpdated = async (updated: InvestigationCase) => {
    setInvestigations((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
    setSelectedCaseId(updated.id);
    await refreshOverview();
  };

  const activeLabel = NAV_ITEMS.find((n) => n.id === view)?.label || 'Overview Dashboard';
  const pendingReviewCount = investigations.filter(
    (c) => c.humanReviewQueueItem && !c.humanReviewQueueItem.resolution
  ).length;

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Mobile sidebar backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-hairline flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-5 border-b border-hairline flex items-center justify-between shrink-0">
          <button
            onClick={() => handleNavigate('overview')}
            className="text-base font-bold tracking-tight text-ink font-display whitespace-nowrap cursor-pointer"
          >
            TrustResolve X
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-ink-muted hover:text-ink cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-accent-soft text-accent'
                    : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'review' && pendingReviewCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-review font-semibold shrink-0">
                    {pendingReviewCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-hairline text-[11px] text-ink-muted space-y-1 shrink-0">
          <div className="font-medium text-ink-secondary">AI Verification Mode</div>
          <div>
            {overview?.geminiConfigured
              ? 'Gemini AI + Deterministic Rules'
              : 'Deterministic Rules (Add key for AI)'}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Clean breadcrumb + single primary action) */}
        <header className="sticky top-0 z-30 h-14 bg-surface border-b border-hairline px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-ink-secondary hover:text-ink cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-ink-muted hidden sm:inline whitespace-nowrap">TrustResolve X</span>
              <span className="text-ink-muted hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-ink truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => handleNavigate(view === 'new' ? 'overview' : 'new')}
              className="px-4 py-2 text-xs font-medium text-white bg-accent rounded-md hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {view === 'new' ? 'Back to Overview' : 'New Investigation'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-8 bg-surface-subtle rounded w-64" />
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-24 bg-surface border border-hairline rounded-lg" />
                ))}
              </div>
              <div className="h-72 bg-surface border border-hairline rounded-lg" />
            </div>
          ) : loadError || !overview || !datasets ? (
            <div className="bg-surface border border-hairline rounded-lg p-8 text-center space-y-3">
              <p className="text-sm text-rejected font-medium">
                {loadError || 'Unable to load application data.'}
              </p>
              <button
                onClick={() => {
                  setLoading(true);
                  loadAll();
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-accent rounded-md cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {view === 'overview' && (
                <OverviewDashboard
                  overview={overview}
                  investigations={investigations}
                  onSelectCase={handleSelectCase}
                  onNavigate={handleNavigate}
                />
              )}
              {view === 'new' && (
                <NewInvestigationView
                  datasets={datasets}
                  onCreated={handleCaseCreated}
                />
              )}
              {view === 'workspace' && (
                <InvestigationWorkspace
                  investigations={investigations}
                  activeCase={activeCase}
                  onSelectCase={setSelectedCaseId}
                  onCaseUpdated={handleCaseUpdated}
                  onNavigate={handleNavigate}
                />
              )}
              {view === 'agents' && (
                <MultiAgentActivityView
                  investigations={investigations}
                  activeCase={activeCase}
                  onSelectCase={setSelectedCaseId}
                />
              )}
              {view === 'evidence' && (
                <EvidenceCenterView
                  datasets={datasets}
                  activeCase={activeCase}
                />
              )}
              {view === 'graph' && (
                <EvidenceGraphView
                  investigations={investigations}
                  activeCase={activeCase}
                  onSelectCase={setSelectedCaseId}
                />
              )}
              {view === 'reports' && (
                <DecisionReportsView
                  investigations={investigations}
                  activeCase={activeCase}
                  onSelectCase={setSelectedCaseId}
                />
              )}
              {view === 'review' && (
                <HumanReviewQueueView
                  investigations={investigations}
                  onSelectCase={handleSelectCase}
                  onCaseUpdated={handleCaseUpdated}
                />
              )}
              {view === 'history' && (
                <InvestigationHistoryView
                  investigations={investigations}
                  onSelectCase={handleSelectCase}
                />
              )}
              {view === 'testing' && (
                <TestingAnalyticsView
                  initialSummary={testSummary}
                  onSummaryUpdated={setTestSummary}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
