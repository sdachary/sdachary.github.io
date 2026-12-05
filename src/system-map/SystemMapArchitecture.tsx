/** ============================================================================
 *  SYSTEM MAP — ARCHITECTURE VIEW (Default)
 *  Clean tiered diagram: horizontal bands, service pills, curved connections
 *  SVG-based, no external deps, fast, accessible
 *  ============================================================================ */

import { useState, useRef, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Icon } from '../components/IconMap';
import type { Service, Connection, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA, getCriticalityColor } from '../data/infrastructure';
import { apiUrl } from '../config/api';
import './SystemMap.css';

// --- Constants ---
const TIER_HEIGHT = 140;
const TIER_GAP = 24;
const PILL_WIDTH = 160;
const PILL_HEIGHT = 40;
const PILL_GAP = 16;
const PADDING_X = 60;
const PADDING_Y = 40;
const LABEL_HEIGHT = 32;

// --- Tier label icons ---
const TIER_ICONS: Record<string, string> = {
  edge: 'cloud',
  data: 'database',
  ai: 'zap',
  dns: 'globe',
  external: 'shield',
  home: 'wifi',
};

// --- Service type icons ---
const TYPE_ICONS: Record<string, string> = {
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

interface Props {
  className?: string;
  onServiceClick?: (service: Service, health: HealthStatus | undefined) => void;
  selectedServiceId?: string | null;
  hoveredServiceId?: string | null;
  onHover?: (serviceId: string | null) => void;
  viewMode?: 'compact' | 'full';
}

export default function SystemMapArchitecture({
  className = '',
  onServiceClick,
  selectedServiceId,
  hoveredServiceId,
  onHover,
  viewMode = 'full',
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [health, setHealth] = useState<Record<string, HealthStatus>>(INFRASTRUCTURE_DATA.health);

  // Responsive dimensions
  useEffect(() => {
    const resize = () => {
      if (svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Layout computation
  const layout = useMemo(() => {
    const tiers = INFRASTRUCTURE_DATA.zones;
    const tierLayouts = tiers.map((tier, tierIndex) => {
      const services = tier.services;
      const totalWidth = services.length * PILL_WIDTH + (services.length - 1) * PILL_GAP;
      const startX = (dimensions.width || 1200) / 2 - totalWidth / 2;
      const y = PADDING_Y + tierIndex * (TIER_HEIGHT + TIER_GAP) + LABEL_HEIGHT + (TIER_HEIGHT - PILL_HEIGHT) / 2;

      return {
        tier,
        tierIndex,
        services: services.map((service, serviceIndex) => ({
          service,
          x: startX + serviceIndex * (PILL_WIDTH + PILL_GAP),
          y,
          centerX: startX + serviceIndex * (PILL_WIDTH + PILL_GAP) + PILL_WIDTH / 2,
          centerY: y + PILL_HEIGHT / 2,
        })),
        labelY: PADDING_Y + tierIndex * (TIER_HEIGHT + TIER_GAP) + LABEL_HEIGHT / 2,
        tierTop: PADDING_Y + tierIndex * (TIER_HEIGHT + TIER_GAP) + LABEL_HEIGHT,
        tierBottom: PADDING_Y + tierIndex * (TIER_HEIGHT + TIER_GAP) + LABEL_HEIGHT + TIER_HEIGHT,
      };
    });

    // Build service position map for connections
    const servicePositions = new Map<string, { x: number; y: number; tierIndex: number }>();
    tierLayouts.forEach(tl => {
      tl.services.forEach(s => {
        servicePositions.set(s.service.id, { x: s.centerX, y: s.centerY, tierIndex: tl.tierIndex });
      });
    });

    // Connection paths
    const connections = INFRASTRUCTURE_DATA.connections
      .map(conn => {
        const from = servicePositions.get(conn.from);
        const to = servicePositions.get(conn.to);
        if (!from || !to) return null;

        const isForward = to.tierIndex > from.tierIndex;
        const isSameTier = to.tierIndex === from.tierIndex;

        let path: string;
        let labelPos: { x: number; y: number };

        if (isSameTier) {
          // Same tier: arc above
          const cx = (from.x + to.x) / 2;
          const cy = Math.min(from.y, to.y) - 60;
          path = `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;
          labelPos = { x: cx, y: cy - 12 };
        } else if (isForward) {
          // Forward: curve down between tiers
          const midX = (from.x + to.x) / 2;
          const midY = (from.y + to.y) / 2;
          path = `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
          labelPos = { x: midX, y: midY };
        } else {
          // Backward: loop around outside
          const offset = 80 + Math.abs(from.tierIndex - to.tierIndex) * 40;
          const midX = from.x < to.x ? from.x - offset : from.x + offset;
          const midY = (from.y + to.y) / 2;
          path = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
          labelPos = { x: midX, y: midY };
        }

        return { ...conn, path, labelPos, fromPos: from, toPos: to };
      })
      .filter(Boolean) as Array<Connection & { path: string; labelPos: { x: number; y: number }; fromPos: { x: number; y: number }; toPos: { x: number; y: number } }>;

    return { tierLayouts, connections, servicePositions };
  }, [dimensions.width]);

  if (!dimensions.width) return null;

  const { tierLayouts, connections } = layout;

  // Determine highlighted connections
  const highlightedServiceId = selectedServiceId || hoveredServiceId;
  const highlightedConnections = highlightedServiceId
    ? new Set(connections.filter(c => c.from === highlightedServiceId || c.to === highlightedServiceId).map(c => `${c.from}-${c.to}`))
    : null;

  // Health polling (every 30s)
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          setHealth(data);
        }
      } catch {
        // Use static health
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`system-map system-map--architecture ${className}`} role="img" aria-label="Infrastructure architecture diagram">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        preserveAspectRatio="xMidYMid meet"
        className="system-map__svg"
      >
        <defs>
          {/* Gradient for tier backgrounds */}
          <linearGradient id="tier-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--color-bg-elevated)" />
            <stop offset="100%" stopColor="var(--color-bg)" />
          </linearGradient>

          {/* Connection arrow marker */}

          {/* Connection arrow marker */}
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto" markerUnits="strokeWidth">
            <path d="M 0 0 L 10 3.5 L 0 7 Z" fill="currentColor" />
          </marker>

          {/* Glow filter for active connections */}
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Tier background bands */}
        {tierLayouts.map(({ tier, tierTop, tierBottom, labelY }) => (
          <g key={tier.id} className="system-map__tier">
            {/* Tier background */}
            <rect
              x={PADDING_X / 2}
              y={tierTop}
              width={dimensions.width - PADDING_X}
              height={tierBottom - tierTop}
              rx={12}
              fill="url(#tier-gradient)"
              stroke={tier.color}
              strokeWidth={1}
              strokeOpacity={0.3}
              className="system-map__tier-bg"
            />

            {/* Tier label */}
            <g className="system-map__tier-label" transform={`translate(${PADDING_X}, ${labelY})`}>
              <Icon name={TIER_ICONS[tier.id] as any} size={16} color={tier.color} weight="bold" aria-hidden="true" />
              <text
                x={24}
                y={4}
                fill="var(--color-fg)"
                fontFamily="var(--font-mono)"
                fontSize={11}
                fontWeight={600}
                letterSpacing="0.15em"
                style={{ textTransform: 'uppercase' }}
              >
                {tier.label}
              </text>
              <text
                x={24}
                y={18}
                fill="var(--color-fg-muted)"
                fontFamily="var(--font-sans)"
                fontSize={10}
                fontWeight={400}
              >
                {tier.subtitle}
              </text>
            </g>
          </g>
        ))}

        {/* Connections */}
        <g className="system-map__connections">
          {connections.map(conn => {
            const isHighlighted = highlightedConnections?.has(`${conn.from}-${conn.to}`);
            const isWarm = highlightedServiceId && (conn.from === highlightedServiceId || conn.to === highlightedServiceId);
            const fromHealth = health[conn.from]?.online;
            const toHealth = health[conn.to]?.online;
            const isHealthy = fromHealth && toHealth;

            return (
              <g key={`${conn.from}-${conn.to}`} className="system-map__connection-group">
                <path
                  d={conn.path}
                  stroke={isHighlighted ? 'var(--color-accent)' : isWarm ? 'var(--color-accent)' : isHealthy ? 'var(--color-border-strong)' : 'var(--color-border)'}
                  strokeWidth={isHighlighted ? 2.5 : isWarm ? 1.8 : 1.2}
                  strokeOpacity={isHighlighted ? 1 : isWarm ? 0.6 : isHealthy ? 0.5 : 0.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  markerEnd="url(#arrowhead)"
                  filter={isHighlighted ? 'url(#glow)' : 'none'}
                  className={`system-map__connection ${isHighlighted ? 'system-map__connection--active' : ''} ${isWarm ? 'system-map__connection--warm' : ''}`}
                />
                {/* Connection label */}
                <text
                  x={conn.labelPos.x}
                  y={conn.labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isHighlighted ? 'var(--color-accent)' : 'var(--color-fg-subtle)'}
                  fontFamily="var(--font-mono)"
                  fontSize={9}
                  fontWeight={500}
                  letterSpacing="0.05em"
                  style={{ textTransform: 'uppercase' }}
                  paintOrder="stroke"
                  stroke="var(--color-bg)"
                  strokeWidth="3"
                  className="system-map__connection-label"
                >
                  {conn.label}
                </text>
              </g>
            );
          })}
        </g>

        {/* Services */}
        <g className="system-map__services">
          {tierLayouts.flatMap(({ services }) =>
            services.map(({ service, x, y }) => {
              const svcHealth = health[service.id];
              const isOnline = svcHealth?.online;
              const isSelected = selectedServiceId === service.id;
              const isHovered = hoveredServiceId === service.id;
              const typeIconName = TYPE_ICONS[service.type] || 'server';
              const criticalityColor = getCriticalityColor(service.criticality);

              return (
                <g
                  key={service.id}
                  className={`system-map__service ${isSelected ? 'system-map__service--selected' : ''} ${isHovered ? 'system-map__service--hovered' : ''}`}
                  transform={`translate(${x}, ${y})`}
                  role="button"
                  tabIndex={onServiceClick ? 0 : -1}
                  aria-pressed={isSelected}
                  aria-label={`${service.name}, ${isOnline ? 'online' : isOnline === false ? 'offline' : 'unknown status'}, ${service.desc}`}
                  onClick={() => onServiceClick?.(service, svcHealth)}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && onServiceClick) { e.preventDefault(); onServiceClick(service, svcHealth); } }}
                  onMouseEnter={() => onHover?.(service.id)}
                  onMouseLeave={() => onHover?.(null)}
                  onFocus={() => onHover?.(service.id)}
                  onBlur={() => onHover?.(null)}
                  style={{ cursor: onServiceClick ? 'pointer' : 'default' }}
                >
                  {/* Pill background */}
                  <motion.rect
                    x={0}
                    y={0}
                    width={PILL_WIDTH}
                    height={PILL_HEIGHT}
                    rx={PILL_HEIGHT / 2}
                    fill={isSelected ? 'var(--color-accent-soft)' : isHovered ? 'var(--color-bg-hover)' : 'var(--color-bg-elevated)'}
                    stroke={isSelected ? 'var(--color-accent)' : isHovered ? 'var(--color-border-strong)' : isOnline ? criticalityColor : 'var(--color-border)'}
                    strokeWidth={isSelected ? 2 : isHovered ? 1.5 : 1}
                    strokeOpacity={isOnline ? 0.6 : 0.3}
                    filter={isSelected ? 'drop-shadow(0 0 12px var(--color-accent))' : 'none'}
                    transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  />

                  {/* Status indicator */}
                  <motion.circle
                    cx={PILL_WIDTH - 14}
                    cy={PILL_HEIGHT / 2}
                    r={5}
                    fill={isOnline ? 'var(--color-success)' : isOnline === false ? 'var(--color-error)' : 'var(--color-warning)'}
                    className="system-map__status-dot"
                    animate={{ boxShadow: isOnline ? '0 0 8px var(--color-success)' : 'none' }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    aria-hidden="true"
                  />

                  {/* Service icon */}
                  <Icon
                    name={typeIconName as any}
                    size={18}
                    color={isSelected ? 'var(--color-accent)' : isOnline ? 'var(--color-fg)' : 'var(--color-fg-muted)'}
                    weight="regular"
                    style={{ pointerEvents: 'none' }}
                    aria-hidden="true"
                  />

                  {/* Service name */}
                  <text
                    x={PILL_WIDTH / 2}
                    y={PILL_HEIGHT / 2 + 4}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isSelected ? 'var(--color-accent)' : isOnline ? 'var(--color-fg)' : 'var(--color-fg-muted)'}
                    fontFamily="var(--font-sans)"
                    fontSize={12}
                    fontWeight={isSelected ? 600 : 500}
                    pointerEvents="none"
                    className="system-map__service-name"
                  >
                    {service.name.length > 18 ? service.name.slice(0, 16) + '…' : service.name}
                  </text>
                </g>
              );
            })
          )}
        </g>
      </svg>

      {/* ViewMode indicator */}
      {viewMode === 'compact' && (
        <div className="system-map__compact-badge">
          <Icon name="stack" size={12} weight="regular" aria-hidden="true" />
          <span>Architecture View</span>
        </div>
      )}
    </div>
  );
}