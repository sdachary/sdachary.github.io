/** ============================================================================
 *  SYSTEM MAP — GRAPH VIEW
 *  Force-directed topology explorer using @xyflow/react (React Flow)
 *  Lazy-loaded, interactive pan/zoom, filter by tier
 *  ============================================================================ */

import { useEffect, useMemo, useRef, useState, Suspense } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Edge,
  Node,
  Handle,
  Position,
} from '@xyflow/react';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA, getCriticalityColor, TIERS } from '../data/infrastructure';
import './SystemMap.css';

// --- Lazy load React Flow styles ---
const ReactFlowStyles = lazy(() => import('@xyflow/react/dist/style.css').then((mod) => ({ default: mod.default as any })));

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
const ServiceEdge = ({ sourceX, sourceY, targetX, targetY, data }: any) => {
  const { connection, isHighlighted, isWarm } = data || {};
  const isHealthy = connection ? (INFRASTRUCTURE_DATA.health[connection.from]?.online && INFRASTRUCTURE_DATA.health[connection.to]?.online) : true;

  const path = `M ${sourceX} ${sourceY} C ${(sourceX + targetX) / 2} ${sourceY}, ${(sourceX + targetX) / 2} ${targetY}, ${targetX} ${targetY}`;

  return (
    <path
      d={path}
      stroke={isHighlighted ? 'var(--color-accent)' : isWarm ? 'var(--color-accent)' : isHealthy ? 'var(--color-border-strong)' : 'var(--color-border)'}
      strokeWidth={isHighlighted ? 2.5 : isWarm ? 1.8 : 1.2}
      strokeOpacity={isHighlighted ? 1 : isWarm ? 0.6 : isHealthy ? 0.5 : 0.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      markerEnd={isHighlighted ? 'url(#graph-arrow-accent)' : 'url(#graph-arrow)'}
      filter={isHighlighted ? 'drop-shadow(0 0 8px var(--color-accent))' : 'none'}
      className="graph-edge"
      style={{ transition: 'stroke 200ms, stroke-width 200ms, filter 200ms' }}
    />
  );
};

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
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ServiceNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [fitView, setFitView] = useState(false);
  const [filterTier, setFilterTier] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const reactFlowInstance = useRef<any>(null);

  // Build nodes/edges from infrastructure data
  useEffect(() => {
    const newNodes: Node<ServiceNodeData>[] = [];
    const newEdges: Edge[] = [];

    INFRASTRUCTURE_DATA.zones.forEach((tier, tierIndex) => {
      tier.services.forEach((service, serviceIndex) => {
        const angle = (serviceIndex / tier.services.length) * Math.PI * 2;
        const radius = 200 + tierIndex * 120;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        newNodes.push({
          id: service.id,
          type: 'service',
          position: { x, y },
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
    setFitView(true);
  }, [setNodes, setEdges, onServiceClick]);

  // Filter nodes/edges based on tier filter and search
  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      if (filterTier !== 'all' && node.data.service.type !== filterTier) return false;
      if (searchQuery && !node.data.service.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [nodes, filterTier, searchQuery]);

  const filteredEdges = useMemo(() => {
    const visibleNodeIds = new Set(filteredNodes.map(n => n.id));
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

  const edgesWithHighlight = useMemo(() => {
    return filteredEdges.map(edge => ({
      ...edge,
      data: {
        ...edge.data,
        isHighlighted: highlightedEdgeIds.has(edge.id),
        isWarm: highlightedServiceId && (edge.source === highlightedServiceId || edge.target === highlightedServiceId),
      },
    }));
  }, [filteredEdges, highlightedEdgeIds, highlightedServiceId]);

  const onConnect = (params: any) => {
    setEdges(eds => addEdge({ ...params, type: 'service-edge', animated: false }, eds));
  };

  const onNodeClick = (_event: React.MouseEvent, node: Node<ServiceNodeData>) => {
    onServiceClick?.(node.data.service, node.data.health);
    onHover?.(node.id);
  };

  const onNodeMouseEnter = (_event: React.MouseEvent, node: Node<ServiceNodeData>) => {
    onHover?.(node.id);
  };

  const onNodeMouseLeave = () => {
    onHover?.(null);
  };

  const onPaneClick = () => {
    onHover?.(null);
  };

  return (
    <div className={`system-map system-map--graph ${className}`} style={{ width: '100%', height: '100%', minHeight: '500px' }}>
      <Suspense fallback={<div className="graph-loading">Loading graph…</div>}>
        <ReactFlowStyles />
        <ReactFlow
          ref={reactFlowInstance}
          nodes={filteredNodes}
          edges={edgesWithHighlight}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onPaneClick={onPaneClick}
          onNodeClick={onNodeClick}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          nodeTypes={{ service: ServiceNode }}
          edgeTypes={{ 'service-edge': ServiceEdge }}
          fitView={fitView}
          attributionPosition="bottom-left"
          minZoom={0.1}
          maxZoom={2}
          defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
          aria-label="Infrastructure topology graph"
        >
          <Background color="var(--color-border)" gap={20} size={1} />
          <Controls />
          <MiniMap
            nodeColor={node => (node.data?.tierColor as string) || 'var(--color-border)'}
            maskColor="rgba(0, 212, 255, 0.1)"
          />
        </ReactFlow>
      </Suspense>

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
          <span className="graph-legend-dot" style={{ background: '#22c55e' }} />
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

// Need to import lazy for ReactFlowStyles
import { lazy } from 'react';