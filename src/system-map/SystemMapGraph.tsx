/** ============================================================================
 *  SYSTEM MAP — GRAPH VIEW
 *  Dark constellation topology on React Flow. Orbs with glyphs instead of cards.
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
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA, TIERS } from '../data/infrastructure';
import { SERVICE_TYPE_ICONS, ZONE_ICONS } from './service-icons';
import { computeGraphLayout, type Point } from './graph-layout';
import './SystemMap.css';

// --- Custom Nodes ---
interface ServiceNodeData extends Record<string, unknown> {
  service: Service;
  health: HealthStatus | undefined;
  onClick?: (service: Service, health: HealthStatus | undefined) => void;
}

const ServiceNode = ({ data }: { data: ServiceNodeData }) => {
  const { service, health, onClick } = data;
  const isOnline = health?.online;
  const status = isOnline ? 'online' : isOnline === false ? 'offline' : 'unknown';

  return (
    <div
      className={`graph-orb graph-orb--${status}`}
      onClick={() => onClick?.(service, health)}
      title={`${service.name} · ${service.type}`}
    >
      <Handle type="target" position={Position.Top} className="graph-orb-handle" />
      <Handle type="source" position={Position.Bottom} className="graph-orb-handle" />

      <span className="graph-orb-glyph">
        <Icon name={SERVICE_TYPE_ICONS[service.type] ?? 'server'} size={18} weight="regular" aria-hidden="true" />
      </span>
      <span className="graph-orb-dot" />
      <span className="graph-orb-label">{service.name}</span>
      <span className="graph-orb-type">{service.type}</span>
    </div>
  );
};

interface ZoneLabelData extends Record<string, unknown> {
  label: string;
  subtitle: string;
  icon: string;
}

/** A cluster caption: glyph plus zone name, floating over the orbs. */
const ZoneLabel = ({ data }: { data: ZoneLabelData }) => (
  <div className="graph-cluster-label">
    <span className="graph-cluster-icon">
      <Icon name={data.icon as any} size={12} weight="regular" aria-hidden="true" />
    </span>
    <span className="graph-cluster-name">{data.label}</span>
    <span className="graph-cluster-sub">{data.subtitle}</span>
  </div>
);

/** A soft disc behind a cluster, so the zones read as constellations. */
const ClusterHalo = ({ data }: { data: { radius: number } }) => (
  <div
    className="graph-cluster-halo"
    style={{ width: data.radius * 2.4, height: data.radius * 2.4 }}
    aria-hidden="true"
  />
);

// --- Custom Edge ---
interface EdgeData extends Record<string, unknown> {
  connection?: { from: string; to: string; label?: string };
  from: Point;
  to: Point;
  isHighlighted?: boolean;
  isWarm?: boolean;
  isOnPath?: boolean;
  pathColor?: string;
}

const ServiceEdge = ({ data }: { data: EdgeData }) => {
  const { connection, from, to, isHighlighted, isWarm, isOnPath, pathColor } = data;
  const isHealthy = connection
    ? INFRASTRUCTURE_DATA.health[connection.from]?.online && INFRASTRUCTURE_DATA.health[connection.to]?.online
    : true;

  const dx = to.x - from.x;
  const path = `M ${from.x} ${from.y} C ${from.x + dx * 0.45} ${from.y}, ${from.x + dx * 0.55} ${to.y}, ${to.x} ${to.y}`;
  const labelX = (from.x + to.x) / 2;
  const labelY = (from.y + to.y) / 2;

  const stroke = isOnPath
    ? (pathColor || 'var(--map-accent)')
    : isHighlighted || isWarm
      ? 'var(--map-accent)'
      : isHealthy ? 'rgba(237, 234, 228, 0.30)' : 'rgba(237, 234, 228, 0.12)';

  return (
    <>
      <BaseEdge
        path={path}
        style={{
          stroke,
          strokeWidth: isOnPath ? 2 : isHighlighted || isWarm ? 1.8 : 1.1,
          strokeOpacity: isOnPath ? 1 : isHighlighted || isWarm ? 0.95 : isHealthy ? 0.75 : 0.35,
          strokeLinecap: 'round',
          filter: isOnPath || isHighlighted ? 'drop-shadow(0 0 6px rgba(232, 122, 78, 0.6))' : 'none',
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

type MapNode = Node;

const nodeTypes = {
  service: ServiceNode,
  zoneLabel: ZoneLabel,
  halo: ClusterHalo,
};
const edgeTypes = { 'service-edge': ServiceEdge };

// --- Graph View Component ---
interface Props {
  className?: string;
  onServiceClick?: (service: Service, health: HealthStatus | undefined) => void;
  selectedServiceId?: string | null;
  hoveredServiceId?: string | null;
  onHover?: (serviceId: string | null) => void;
}

const ORB_W = 132;
const ORB_H = 96;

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
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [isReady, setIsReady] = useState(false);
  const reactFlowInstance = useRef<any>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fittedRef = useRef('');

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setBox(prev =>
        Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1
          ? prev
          : { width: rect.width, height: rect.height }
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(
    () => computeGraphLayout(INFRASTRUCTURE_DATA.zones, box.width, box.height),
    [box]
  );

  // Mark as ready once we have a valid layout
  useEffect(() => {
    if (layout.points.size > 0) {
      setIsReady(true);
    }
  }, [layout]);

  // Build nodes/edges from infrastructure data
  useEffect(() => {
    if (!layout.points.size) return;
    const newNodes: MapNode[] = [];

    layout.clusters.forEach(cluster => {
      const zone = INFRASTRUCTURE_DATA.zones.find(z => z.id === cluster.id);
      if (!zone) return;
      newNodes.push({
        id: `halo-${cluster.id}`,
        type: 'halo',
        position: { x: cluster.anchor.x - cluster.radius * 1.2, y: cluster.anchor.y - cluster.radius * 1.2 },
        data: { radius: cluster.radius },
        draggable: false,
        selectable: false,
        focusable: false,
        zIndex: -2,
      } as Node);

      const caption = layout.labels.get(cluster.id);
      newNodes.push({
        id: `zone-${cluster.id}`,
        type: 'zoneLabel',
        position: {
          x: (caption?.x ?? cluster.anchor.x) - ORB_W / 2,
          y: (caption?.y ?? cluster.anchor.y) - 16,
        },
        data: {
          label: zone.label,
          subtitle: zone.subtitle,
          icon: ZONE_ICONS[zone.id] ?? 'stack',
        },
        draggable: false,
        selectable: false,
        focusable: false,
        zIndex: -1,
      } as Node);
    });

    INFRASTRUCTURE_DATA.zones.forEach(zone => {
      zone.services.forEach(service => {
        const point = layout.points.get(service.id);
        if (!point) return;
        newNodes.push({
          id: service.id,
          type: 'service',
          position: { x: point.x - ORB_W / 2, y: point.y - ORB_H / 2 + 14 },
          data: {
            service,
            health: INFRASTRUCTURE_DATA.health[service.id],
            onClick: onServiceClick,
          },
          draggable: false,
        } as Node<ServiceNodeData>);
      });
    });

    const newEdges: Edge[] = INFRASTRUCTURE_DATA.connections.flatMap(conn => {
      const from = layout.points.get(conn.from);
      const to = layout.points.get(conn.to);
      if (!from || !to) return [];
      return [{
        id: `${conn.from}-${conn.to}`,
        source: conn.from,
        target: conn.to,
        type: 'service-edge',
        data: { connection: conn, from, to },
        animated: false,
        style: { pointerEvents: 'none' },
      }];
    });

    setNodes(newNodes);
    setEdges(newEdges);
  }, [layout, setNodes, setEdges, onServiceClick]);

  // Fit once per canvas size (not on every filter change: the reader's pan
  // should survive filtering).
  useEffect(() => {
    if (!box.width || !box.height) return;
    const key = `${Math.round(box.width)}x${Math.round(box.height)}`;
    if (fittedRef.current === key) return;
    fittedRef.current = key;
    const id = window.setTimeout(() => {
      if (layout.mode === 'constellation') {
        reactFlowInstance.current?.fitView({ padding: 0.06, duration: 300 });
      } else {
        // The row layout is taller than the canvas: start at the top and let
        // the reader pan, instead of shrinking the orbs to illegibility.
        reactFlowInstance.current?.setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 300 });
      }
    }, 80);
    return () => window.clearTimeout(id);
  }, [box, layout.mode]);

  // Filter nodes/edges based on tier filter and search
  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      if (node.type === 'halo' || node.type === 'zoneLabel') {
        const zoneId = node.id.replace(/^(halo|zone)-/, '');
        const zone = INFRASTRUCTURE_DATA.zones.find(z => z.id === zoneId);
        if (!zone) return false;
        if (filterTier !== 'all' && zone.id !== filterTier) return false;
        return zone.services.some(s =>
          !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      const zone = INFRASTRUCTURE_DATA.zones.find(z => z.services.some(s => s.id === node.id));
      if (filterTier !== 'all' && zone?.id !== filterTier) return false;
      if (searchQuery) {
        if (node.type !== 'service') return false;
        const service = (node.data as ServiceNodeData).service;
        if (!service.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      }
      return true;
    });
  }, [nodes, filterTier, searchQuery]);

  const filteredEdges = useMemo(() => {
    const visibleNodeIds = new Set(
      filteredNodes.filter(n => n.type === 'service').map(n => n.id)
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
        isWarm: Boolean(highlightedServiceId) && (edge.source === highlightedServiceId || edge.target === highlightedServiceId),
        isOnPath: pathEdgeIds.has(edge.id),
        pathColor: selectedPath?.color,
      },
    }));
  }, [filteredEdges, highlightedEdgeIds, highlightedServiceId, pathEdgeIds, selectedPath]);

  const onNodeClick = (_event: React.MouseEvent, node: MapNode) => {
    if (node.type !== 'service') return;
    const { service, health } = node.data as ServiceNodeData;
    onServiceClick?.(service, health);
    onHover?.(node.id);
  };

  const onNodeMouseEnter = (_event: React.MouseEvent, node: MapNode) => {
    if (node.type !== 'service') return;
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
      <div className="graph-canvas-wrap" ref={wrapRef}>
        {/* Loading skeleton overlay */}
        {!isReady && (
          <div className="graph-loading-overlay" aria-busy="true" aria-label="Loading topology graph">
            <div className="skeleton-band" />
            <div className="skeleton-band" />
            <div className="skeleton-band" />
            <div className="skeleton-band" />
            <div className="skeleton-band" />
            <div className="skeleton-band" />
          </div>
        )}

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
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
          minZoom={0.35}
          maxZoom={2}
          aria-label="Infrastructure topology graph"
        >
          <Background color="rgba(237, 234, 228, 0.07)" gap={26} size={1} />
          <Controls showInteractive={false} />
          <MiniMap
            nodeColor={node => (node.type === 'service' ? 'rgba(232, 122, 78, 0.45)' : 'rgba(237, 234, 228, 0.08)')}
            nodeStrokeWidth={0}
            nodeBorderRadius={3}
            maskColor="rgba(20, 18, 15, 0.72)"
            style={{ width: 132, height: 86 }}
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
            onClick={() => reactFlowInstance.current?.fitView({ padding: 0.06, duration: 500 })}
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
          <span className="graph-legend-dot" style={{ background: '#34D399' }} />
          <span>Online</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: '#F87171' }} />
          <span>Offline</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: '#FBBF24' }} />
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
          <span className="graph-legend-dot" style={{ background: '#3b82f6' }} />
          <span>Medium</span>
        </div>
        <div className="graph-legend-item">
          <span className="graph-legend-dot" style={{ background: '#94a3b8' }} />
          <span>Low</span>
        </div>
      </div>
    </div>
  );
}
