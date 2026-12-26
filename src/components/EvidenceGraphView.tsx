import { useState } from 'react';
import type { GraphNode, InvestigationCase } from '../shared/types.ts';

interface EvidenceGraphViewProps {
  investigations: InvestigationCase[];
  activeCase: InvestigationCase | null;
  onSelectCase: (id: string) => void;
}

const NODE_WIDTH = 152;
const NODE_HEIGHT = 76;
const COL_GAP = 188;
const ROW_Y = [64, 192, 320];

function statusBorder(status: GraphNode['status']): string {
  if (status === 'Verified' || status === 'CLAIM SUPPORTED') return '#15803D';
  if (status === 'Conflicting' || status === 'CLAIM REJECTED') return '#B91C1C';
  if (status === 'Missing') return '#94A3B8';
  if (status === 'HUMAN REVIEW REQUIRED' || status === 'Unverified') return '#B45309';
  return '#1E3A5F';
}

function statusText(status: GraphNode['status']): string {
  if (status === 'Verified' || status === 'CLAIM SUPPORTED') return '#15803D';
  if (status === 'Conflicting' || status === 'CLAIM REJECTED') return '#B91C1C';
  if (status === 'Missing') return '#64748B';
  if (status === 'HUMAN REVIEW REQUIRED' || status === 'Unverified') return '#B45309';
  return '#475569';
}

export function EvidenceGraphView({
  investigations,
  activeCase,
  onSelectCase,
}: EvidenceGraphViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node-verify');
  const [highlightConflicts, setHighlightConflicts] = useState(false);

  if (!activeCase) {
    return (
      <div className="bg-surface border border-hairline rounded-lg p-12 text-center text-sm text-ink-secondary">
        Select an investigation case to visualize its evidence graph.
      </div>
    );
  }

  const { nodes, edges } = activeCase.evidenceGraph;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const selectedNode = nodeMap.get(selectedNodeId) || nodes[nodes.length - 1];

  const getCoords = (n: GraphNode) => ({
    x: 32 + n.column * COL_GAP,
    y: ROW_Y[n.row] ?? ROW_Y[1],
  });

  const svgWidth = 32 + nodes.length * COL_GAP;
  const svgHeight = 450;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Evidence Relationship Graph
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Interactive lineage tracing Customer → Complaint → Merchant → Offer → Transaction → Bill → Verification → Decision. Select any node to inspect its traceable source details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => setHighlightConflicts(!highlightConflicts)}
            className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              highlightConflicts
                ? 'bg-rejected-soft text-rejected border-rejected/40'
                : 'bg-surface text-ink-secondary border-hairline hover:text-ink'
            }`}
          >
            {highlightConflicts ? 'Showing Conflicts Only' : 'Highlight Conflicts'}
          </button>
          <select
            value={activeCase.id}
            onChange={(e) => {
              onSelectCase(e.target.value);
              setSelectedNodeId('node-verify');
            }}
            aria-label="Select investigation case"
            className="px-3 py-2 text-sm font-mono bg-surface border border-hairline rounded-md cursor-pointer"
          >
            {investigations.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.id} — {inv.customer.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-hairline flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-muted">
          <span className="font-medium text-ink">Edge Legend:</span>
          <span className="text-supported">Solid Green = Verified Match</span>
          <span className="text-rejected">Solid Crimson = Conflict / Reused</span>
          <span className="text-ink-muted">Dashed Gray = Missing Evidence</span>
          <span className="text-accent">Solid Slate = Fairness Protected</span>
        </div>

        <div className="overflow-x-auto bg-canvas/50 p-2">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[1160px] h-auto select-none"
            role="img"
            aria-label="Evidence relationship graph"
          >
            <defs>
              <marker id="arrow-normal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#64748B" />
              </marker>
              <marker id="arrow-verified" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#15803D" />
              </marker>
              <marker id="arrow-conflict" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#B91C1C" />
              </marker>
              <marker id="arrow-missing" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#94A3B8" />
              </marker>
              <marker id="arrow-fairness" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#1E3A5F" />
              </marker>
            </defs>

            {/* Stage Column Labels */}
            {nodes.map((n) => {
              const { x } = getCoords(n);
              return (
                <text
                  key={`col-${n.id}`}
                  x={x + NODE_WIDTH / 2}
                  y={28}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {n.stage}
                </text>
              );
            })}

            {/* Edges */}
            {edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const a = getCoords(fromNode);
              const b = getCoords(toNode);
              const x1 = a.x + NODE_WIDTH;
              const y1 = a.y + NODE_HEIGHT / 2;
              const x2 = b.x;
              const y2 = b.y + NODE_HEIGHT / 2;
              const midX = (x1 + x2) / 2;

              const isDimmed = highlightConflicts && edge.type !== 'conflict';
              const stroke =
                edge.type === 'verified'
                  ? '#15803D'
                  : edge.type === 'conflict'
                    ? '#B91C1C'
                    : edge.type === 'missing'
                      ? '#94A3B8'
                      : edge.type === 'fairness'
                        ? '#1E3A5F'
                        : '#64748B';

              return (
                <g key={edge.id} opacity={isDimmed ? 0.18 : 1}>
                  <path
                    d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2 - 2} ${y2}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={edge.type === 'conflict' ? 2.2 : 1.5}
                    strokeDasharray={edge.type === 'missing' ? '5 4' : undefined}
                    markerEnd={`url(#arrow-${edge.type})`}
                  />
                  <rect
                    x={midX - 30}
                    y={(y1 + y2) / 2 - 9}
                    width="60"
                    height="17"
                    rx="3"
                    fill="#FFFFFF"
                    stroke="#E2E8F0"
                    strokeWidth="0.75"
                  />
                  <text
                    x={midX}
                    y={(y1 + y2) / 2 + 3}
                    textAnchor="middle"
                    fill={stroke}
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="500"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const { x, y } = getCoords(node);
              const isSelected = selectedNode.id === node.id;
              const borderColor = statusBorder(node.status);
              const textColor = statusText(node.status);
              const isDimmed =
                highlightConflicts &&
                node.status !== 'Conflicting' &&
                node.status !== 'CLAIM REJECTED';

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                  opacity={isDimmed ? 0.3 : 1}
                >
                  <rect
                    x={x}
                    y={y}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    rx="6"
                    fill="#FFFFFF"
                    stroke={isSelected ? '#1E3A5F' : borderColor}
                    strokeWidth={isSelected ? 2.4 : 1.25}
                  />
                  <text
                    x={x + 12}
                    y={y + 20}
                    fill="#64748B"
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.sourceId.length > 18 ? `${node.sourceId.slice(0, 17)}…` : node.sourceId}
                  </text>
                  <text
                    x={x + 12}
                    y={y + 40}
                    fill="#0F172A"
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {node.label.length > 19 ? `${node.label.slice(0, 18)}…` : node.label}
                  </text>
                  <text
                    x={x + 12}
                    y={y + 59}
                    fill={textColor}
                    fontSize="10"
                    fontWeight="500"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.sublabel.length > 22 ? `${node.sublabel.slice(0, 21)}…` : node.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Node Inspector */}
      {selectedNode && (
        <div className="bg-surface border border-hairline rounded-lg p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-ink-muted">Selected Stage</div>
            <div className="mt-1 text-base font-semibold text-ink">{selectedNode.stage}</div>
            <div className="mt-0.5 text-xs font-mono text-ink-muted">{selectedNode.sourceId}</div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Node Value</div>
            <div className="mt-1 text-sm font-semibold text-ink">{selectedNode.label}</div>
            <div className="mt-0.5 text-xs font-mono text-ink-secondary">{selectedNode.sublabel}</div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Status</div>
            <div className="mt-1 text-sm font-semibold" style={{ color: statusText(selectedNode.status) }}>
              {selectedNode.status}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Traceable Details</div>
            <p className="mt-1 text-xs text-ink-secondary leading-relaxed">{selectedNode.details}</p>
          </div>
        </div>
      )}
    </div>
  );
}
