/** ============================================================================
 *  SYSTEM MAP — GRAPH VIEW
 *  Force-directed topology explorer using @xyflow/react (React Flow)
 *  Lazy-loaded, interactive pan/zoom, filter by tier.
 *  Nodes sit on the same tier-band geometry as the Flow view, so both views
 *  read as one system: edge → data → AI → DNS → external → home.
 *  ============================================================================ */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Edge,
  type Node,
  Handle,
  Position,
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA, getCriticalityColor, TIERS } from '../data/infrastructure';
import { computeFlowLayout } from './flow-layout';
import './SystemMap.css';

// --- Custom Nodes ---
interface ServiceNodeData extends Record<string, unknown> {
  service: Service;
  health: HealthStatus | undefined;
  tierColor: string;
  onClick?: (service: Service, health: HealthStatus | undefined) => void;
}

const ServiceNode = ({ data }: { data: ServiceNodeData }) => {
  const { service, health, tierColor, onClick } = data;
  const isOnline = health?.online;
  const typeIconName = TYPE_ICON_MAP[service.type] || 'server';

  return (
    <div
      className="graph-node"
      style={{
        '--tier-color': tierColor,
        '--health-color': isOnline ? 'var(--color-success)' : isOnline === false ? 'var(--color-error)' : 'var(--color-warning)',
        '--criticality-color': getCriticalityColor(service.criticality),
      } as React.CSSProperties}
      onClick={() => onClick?.(service, health)}
    >
      <Handle type="target" position={Position.Left} className="graph-handle" />
      <Handle type="source" position={Position.Right} className="graph-handle" />

      <div className="graph-node-content">
        <div className="graph-node-icon" style={{ background: tierColor + '20' }}>
          <Icon name={typeIconName as any} size={18} color={isOnline ? 'var(--color-fg)' : 'var(--color-fg-muted)'} weight="regular" />
        </div>
        <div className="graph-node-info">
          <span className="graph-node-name">{service.name}</span>
          <span className="graph-node-type">{service.type}</span>
        </div>
        <div className="graph-node-status">
          <span className="graph-status-dot" style={{ background: isOnline ? 'var(--color-success)' : isOnline === false ? 'var(--color-error)' : 'var(--color-warning)' }} />
        </div>
      </div>
    </div>
  );
};

const TYPE_ICON_MAP: Record<string, string> = {
  app: 'monitor',
  database: 'database',
  api: 'gitbranch',
  monitoring: 'server',
  ai: 'zap',
  service: 'terminal',
  dns: 'globe',
  network: 'wifi',
  security: 'shield',
  scm: 'gitbranch',
  saas: 'cloud',
  host: 'harddrive',
};

// --- Custom Edge ---
const ServiceEdge = ({
  sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data,
}: EdgeProps) => {
  const { connection, isHighlighted, isWarm, isOnPath, pathColor } = (data || {}) as {
    connection?: { from: string; to: string; label?: string };
    isHighlighted?: boolean;
    isWarm?: boolean;
    isOnPath?: boolean;
    pathColor?: string;
  };
  const isHealthy = connection
    ? (INFRASTRUCTURE_DATA.health[connection.from]?.online && INFRASTRUCTURE_DATA.health[connection.to]?.online)
    : true;

  const [path, labelX, labelY] = getBezierPath({
    sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition,
  });

  const stroke = isOnPath
    ? (pathColor || 'var(--color-accent)')
    : isHighlighted
      ? 'var(--color-accent)'
      : isWarm
        ? 'var(--color-accent)'
        : isHealthy ? 'var(--color-border-strong)' : 'var(--color-border)';

  return (
    <>
      <BaseEdge
        path={path}
        markerEnd={isOnPath || isHighlighted ? 'url(#graph-arrow-accent)' : 'url(#graph-arrow)'}
        style={{
          stroke,
          strokeWidth: isOnPath ? 2.5 : isHighlighted ? 2.5 : isWarm ? 1.8 : 1.2,
          strokeOpacity: isOnPath ? 1 : isHighlighted ? 1 : isWarm ? 0.6 : isHealthy ? 0.5 : 0.25,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          filter: isOnPath || isHighlighted ? 'drop-shadow(0 0 8px var(--color-accent))' : 'none',
          transition: 'stroke 200ms, stroke-width 200ms, filter 200ms',
        }}
      />
      {(isOnPath || isHighlighted) && connection?.label && (
        <EdgeLabelRenderer>
          <div
            className={`graph-edge-label ${isOnPath ? 'graph-edge-label--on-path' : ''}`}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              ...(isOnPath && pathColor ? { color: pathColor, borderColor: pathColor } : {}),
            }}
          >
            {connection.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

/** Faint band behind each tier, so the graph reads as tiers like the Flow view. */
const TierBand = ({ data }: { data: { label: string; subtitle: string; color: string } }) => (
  <div
    className="graph-tier-band"
    style={{ '--tier-color': data.color } as React.CSSProperties}
    aria-hidden="true"
  >
    <span className="graph-tier-band-label">{data.label}</span>
    <span className="graph-tier-band-sub">{data.subtitle}</span>
  </div>
);

interface TierBandData extends Record<string, unknown> {
  label: string;
  subtitle: string;
  color: string;
}

/** A node is either a service (interactive) or a tier band (background). */
type MapNode = Node<ServiceNodeData> | Node<TierBandData>;

const isServiceNode = (node: MapNode): node is Node<ServiceNodeData> =>
  node.type === 'service';

const nodeTypes = { service: ServiceNode, tierBand: TierBand };
const edgeTypes = { 'service-edge': ServiceEdge };

// --- Graph View Component ---
interface Props {
  className?: string;
  onServiceClick?: (service: Service, health: HealthStatus | undefined) => void;
  selectedServiceId?: string | null;
  hoveredServiceId?: string | null;
  onHover?: (serviceId: string | null) => void;
}

export default function SystemMapGraph({
  className = '',
  onServiceClick,
  selectedServiceId,
  hoveredServiceId,
  onHover,
}: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<MapNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [filterTier, setFilterTier] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPathId, setSelectedPathId] = useState<string | 'all'>('all');
  const reactFlowInstance = useRef<any>(null);

  // Same tier-band geometry the Flow view uses, so the two views agree.
  const layout = useMemo(() => computeFlowLayout(INFRASTRUCTURE_DATA.zones), []);

  // Build nodes/edges from infrastructure data
  useEffect(() => {
    const newNodes: MapNode[] = [];
    const newEdges: Edge[] = [];

    // Tier bands first so services paint over them.
    INFRASTRUCTURE_DATA.zones.forEach((tier, tierIndex) => {
      const band = layout.tiers[tierIndex];
      if (!band) return;
      const services = tier.services;
      const width = services.length * 172 + (services.length - 1) * 14;
      newNodes.push({
        id: `tier-${tier.id}`,
        type: 'tierBand',
        position: { x: 64 - 18, y: band.y },
        data: { label: tier.label, subtitle: tier.subtitle, color: tier.color },
        style: { width, height: band.height },
        draggable: false,
        selectable: false,
        focusable: false,
        zIndex: -1,
      } as Node<TierBandData>);
    });

    INFRASTRUCTURE_DATA.zones.forEach((tier) => {
      tier.services.forEach((service) => {
        const pill = layout.pillById.get(service.id);
        if (!pill) return;
        newNodes.push({
          id: service.id,
          type: 'service',
          position: { x: pill.x, y: pill.y },
          data: {
            service,
            health: INFRASTRUCTURE_DATA.health[service.id],
            tierColor: tier.color,
            onClick: onServiceClick,
          },
          draggable: true,
        });
      });
    });

    INFRASTRUCTURE_DATA.connections.forEach(conn => {
      newEdges.push({
        id: `${conn.from}-${conn.to}`,
        source: conn.from,
        target: conn.to,
        type: 'service-edge',
        data: { connection: conn },
        animated: false,
        style: { pointerEvents: 'none' },
      });
    });

    setNodes(newNodes);
    setEdges(newEdges);
  }, [layout, setNodes, setEdges, onServiceClick]);

  // Filter nodes/edges based on tier filter and search
  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      // A tier band's id is `tier-<zoneId>`, not a service id, so match the
      // zone by that id — looking up service membership silently dropped every
      // band and the tier backgrounds never rendered.
      const zone = node.type === 'tierBand'
        ? INFRASTRUCTURE_DATA.zones.find(z => `tier-${z.id}` === node.id)
        : INFRASTRUCTURE_DATA.zones.find(z => z.services.some(s => s.id === node.id));
      if (node.type === 'tierBand') {
        // Keep a tier band only when one of its services survives the filters.
        if (!zone) return false;
        return zone.services.some(s => {
          if (filterTier !== 'all' && zone.id !== filterTier) return false;
          if (searchQuery && !s.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
          return true;
        });
      }
      if (filterTier !== 'all' && zone?.id !== filterTier) return false;
      if (searchQuery) {
        if (!isServiceNode(node)) return false;
        if (!node.data.service.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      }
      return true;
    });
  }, [nodes, filterTier, searchQuery]);

  const filteredEdges = useMemo(() => {
    const visibleNodeIds = new Set(
      filteredNodes.filter(n => n.type !== 'tierBand').map(n => n.id)
    );
    return edges.filter(edge => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target));
  }, [edges, filteredNodes]);

  // Highlight connections for selected/hovered service
  const highlightedServiceId = selectedServiceId || hoveredServiceId;
  const highlightedEdgeIds = useMemo(() => {
    if (!highlightedServiceId) return new Set<string>();
    return new Set(
      edges
        .filter(e => e.source === highlightedServiceId || e.target === highlightedServiceId)
        .map(e => e.id)
    );
  }, [edges, highlightedServiceId]);

  // Highlight the hops of a selected request path
  const selectedPath = useMemo(
    () => selectedPathId === 'all'
      ? null
      : INFRASTRUCTURE_DATA.requestPaths.find(p => p.id === selectedPathId) ?? null,
    [selectedPathId]
  );

  const pathEdgeIds = useMemo(() => {
    if (!selectedPath) return new Set<string>();
    const ids = new Set<string>();
    for (let i = 0; i < selectedPath.steps.length - 1; i++) {
      ids.add(`${selectedPath.steps[i]}-${selectedPath.steps[i + 1]}`);
    }
    return ids;
  }, [selectedPath]);

  const edgesWithHighlight = useMemo(() => {
    return filteredEdges.map(edge => ({
      ...edge,
      data: {
        ...edge.data,
        isHighlighted: highlightedEdgeIds.has(edge.id),
        isWarm: highlightedServiceId && (edge.source === highlightedServiceId || edge.target === highlightedServiceId),
        isOnPath: pathEdgeIds.has(edge.id),
        pathColor: selectedPath?.color,
      },
    }));
  }, [filteredEdges, highlightedEdgeIds, highlightedServiceId, pathEdgeIds, selectedPath]);

  const onNodeClick = (_event: React.MouseEvent, node: MapNode) => {
    if (!isServiceNode(node)) return;
    onServiceClick?.(node.data.service, node.data.health);
    onHover?.(node.id);
  };

  const onNodeMouseEnter = (_event: React.MouseEvent, node: MapNode) => {
    if (!isServiceNode(node)) return;
    onHover?.(node.id);
  };

  const onNodeMouseLeave = () => {
    onHover?.(null);
  };

  const onPaneClick = () => {
    onHover?.(null);
  };

  return (
    <div className={`system-map system-map--graph ${className}`}>
      <div className="graph-canvas-wrap">
        <ReactFlow
          ref={reactFlowInstance}
          nodes={filteredNodes}
          edges={edgesWithHighlight}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onPaneClick={onPaneClick}
          onNodeClick={onNodeClick}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: { top: '56px', left: '12px', right: '12px', bottom: '12px' } }}
          attributionPosition="bottom-left"
          minZoom={0.1}
          maxZoom={2}
          aria-label="Infrastructure topology graph"
        >
          <Background color="var(--color-border)" gap={20} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(node) => (node.data?.tierColor as string) || '#a8a29e'}
            nodeStrokeWidth={0}
            nodeBorderRadius={3}
            maskColor="rgba(250, 250, 248, 0.72)"
            pannable
            zoomable
          />
        </ReactFlow>
      </div>

      {/* Toolbar */}
      <div className="graph-toolbar">
        <div className="graph-toolbar-group">
          <label className="graph-search" htmlFor="graph-search">
            <Icon name="search" size={14} weight="regular" />
            <input
              id="graph-search"
              type="search"
              placeholder="Search services…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="graph-search-input"
            />
          </label>

          <select
            value={filterTier}
            onChange={e => setFilterTier(e.target.value)}
            className="graph-filter"
            aria-label="Filter by tier"
          >
            <option value="all">All Tiers</option>
            {TIERS.map(t => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>

          <select
            value={selectedPathId}
            onChange={e => setSelectedPathId(e.target.value)}
            className="graph-filter"
            aria-label="Highlight a request path"
          >
            <option value="all">All Paths</option>
            {INFRASTRUCTURE_DATA.requestPaths.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>

        <div className="graph-toolbar-group">
          <button
            onClick={() => reactFlowInstance.current?.fitView({ padding: 0.1, duration: 500 })}
            className="graph-btn"
            aria-label="Fit view"
          >
            <Icon name="stack" size={16} weight="regular" />
          </button>
          <button
            onClick={() => reactFlowInstance.current?.setViewport({ x: 0, y: 0, zoom: 0.8 }, { duration: 500 })}
            className="graph-btn"
            aria-label="Reset view"
          >
            <Icon name="chevronright" size={16} weight="regular" style={{ transform: 'rotate(180deg)' }} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="graph-legend">
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: 'var(--color-success)' }} />
          <span>Online</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: 'var(--color-error)' }} />
          <span>Offline</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: 'var(--color-warning)' }} />
          <span>Unknown</span>
        </div>
        <div className="graph-legend-divider" />
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: '#ef4444' }} />
          <span>Critical</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: '#f59e0b' }} />
          <span>High</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: 'var(--color-accent)' }} />
          <span>Medium</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: 'var(--color-success)' }} />
          <span>Low</span>
        </div>
      </div>

      {/* Edge markers (defs) */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
        <defs>
          <marker id="graph-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto" markerUnits="strokeWidth">
            <path d="M 0 0 L 10 3.5 L 0 7 Z" fill="var(--color-border)" />
          </marker>
          <marker id="graph-arrow-accent" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto" markerUnits="strokeWidth">
            <path d="M 0 0 L 10 3.5 L 0 7 Z" fill="var(--color-accent)" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}
