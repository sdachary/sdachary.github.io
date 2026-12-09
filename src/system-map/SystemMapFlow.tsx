/** ============================================================================
 *  SYSTEM MAP — FLOW VIEW
 *  Dark console theme with icon+label pills for instant recognition.
 *  ============================================================================ */

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  ArrowCounterClockwise,
  Lightning,
  CaretDown,
} from '@phosphor-icons/react';
import type { HealthStatus, Service } from '../types';
import { INFRASTRUCTURE_DATA } from '../data/infrastructure';
import { Icon } from '../components/IconMap';
import { apiUrl } from '../config/api';
import { SERVICE_TYPE_ICONS, ZONE_ICONS } from './service-icons';
import {
  computeFlowLayout, sampleConnection, polylineLengths, pointAtLength,
  type PillRect,
} from './flow-layout';
import { normalizeHealth } from './health';
import './SystemMap.css';

/* ---------- theme (dark console) ---------- */
const T = {
  bandFill: 'rgba(237, 234, 228, 0.028)',
  bandStroke: 'rgba(237, 234, 228, 0.10)',
  dotGrid: 'rgba(237, 234, 228, 0.07)',
  conn: 'rgba(237, 234, 228, 0.20)',
  online: '#34D399',
  offline: '#F87171',
  unknown: '#FBBF24',
};

function statusColor(h?: HealthStatus): string {
  if (!h || h.online === undefined) return T.unknown;
  return h.online ? T.online : T.offline;
}

function statusLabel(h?: HealthStatus): string {
  if (!h || h.online === undefined) return 'status unknown';
  return h.online ? 'online' : 'offline';
}

interface Particle {
  pathIndex: number;
  dist: number;
  speed: number;
  trail: Array<{ x: number; y: number }>;
}

interface Props {
  className?: string;
  onServiceClick?: (service: Service, health: HealthStatus | undefined) => void;
  canvasHeight?: number;
}

export default function SystemMapFlow({ className = '', onServiceClick, canvasHeight }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const healthRef = useRef<Record<string, HealthStatus>>(INFRASTRUCTURE_DATA.health);
  const hoverRef = useRef<string | null>(null);
  const pillsRef = useRef<PillRect[]>([]);
  const dprRef = useRef(1);
  const particlesRef = useRef<Particle[]>([]);
  const pathPolysRef = useRef<Array<{ path: { id: string; label: string; steps: string[]; color: string; particleSpeed?: number }; points: Array<{ x: number; y: number }>; cumulative: number[]; total: number }>>([]);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedPathId, setSelectedPathId] = useState<string | 'all'>('all');
  const [box, setBox] = useState({ width: 0, height: 0 });

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const selectedPathRef = useRef(selectedPathId);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  selectedPathRef.current = selectedPathId;

  const layout = useMemo(() => computeFlowLayout(INFRASTRUCTURE_DATA.zones, box), [box]);
  pillsRef.current = layout.pills;

  const serviceIndex = useMemo(() => {
    const map = new Map<string, Service>();
    const zoneColor = new Map<string, string>();
    for (const zone of INFRASTRUCTURE_DATA.zones) {
      for (const service of zone.services) {
        map.set(service.id, service);
        zoneColor.set(service.id, zone.color);
      }
    }
    return { map, zoneColor };
  }, []);

  const connections = useMemo(
    () =>
      INFRASTRUCTURE_DATA.connections.flatMap(c => {
        const a = layout.pillById.get(c.from);
        const b = layout.pillById.get(c.to);
        return a && b ? [{ conn: c, points: sampleConnection(a, b) }] : [];
      }),
    [layout]
  );

  const pathPolys = useMemo(
    () =>
      INFRASTRUCTURE_DATA.requestPaths.map(rp => {
        const points: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < rp.steps.length - 1; i++) {
          const a = layout.pillById.get(rp.steps[i]);
          const b = layout.pillById.get(rp.steps[i + 1]);
          if (a && b) points.push(...sampleConnection(a, b));
        }
        const cumulative = polylineLengths(points);
        return { path: rp, points, cumulative, total: cumulative[cumulative.length - 1] ?? 0 };
      }),
    [layout]
  );
  pathPolysRef.current = pathPolys;

  useEffect(() => {
    particlesRef.current = INFRASTRUCTURE_DATA.requestPaths.flatMap((rp, i) =>
      [0, 0.5].map(offset => ({
        pathIndex: i,
        dist: (pathPolys[i]?.total ?? 0) * offset + Math.random() * 60,
        speed: (rp.particleSpeed ?? 1) * 150,
        trail: [] as Array<{ x: number; y: number }>,
      }))
    );
  }, [pathPolys]);

  useEffect(() => {
    let cancelled = false;
    const fetchHealth = async () => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) healthRef.current = normalizeHealth(data, healthRef.current);
        }
      } catch {
        /* keep last known health */
      }
    };
    fetchHealth();
    const id = setInterval(fetchHealth, 30000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      const rect = wrap.getBoundingClientRect();
      setBox(prev =>
        Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1
          ? prev
          : { width: rect.width, height: rect.height }
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const draw = useCallback((ctx: CanvasRenderingContext2D, advanceMs: number) => {
    const W = layout.width;
    const H = layout.height;
    const selected = selectedPathRef.current;
    const hovered = hoverRef.current;

    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = T.dotGrid;
    for (let x = 24; x < W; x += 28) {
      for (let y = 24; y < H; y += 28) {
        ctx.fillRect(x, y, 1.4, 1.4);
      }
    }

    layout.tiers.forEach(tier => {
      ctx.beginPath();
      ctx.roundRect(12, tier.y, W - 24, tier.height, 14);
      ctx.fillStyle = T.bandFill;
      ctx.fill();
      ctx.strokeStyle = T.bandStroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    const selectedPath = selected === 'all' ? null : pathPolysRef.current.find(p => p.path.id === selected)?.path ?? null;
    const servicesInSelected = selectedPath ? new Set(selectedPath.steps) : null;

    connections.forEach(({ conn, points }) => {
      const dim = servicesInSelected && !(servicesInSelected.has(conn.from) && servicesInSelected.has(conn.to));
      const hot = hovered === conn.from || hovered === conn.to;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.strokeStyle = hot ? 'rgba(232, 122, 78, 0.9)' : T.conn;
      ctx.globalAlpha = dim ? 0.14 : hot ? 1 : 0.85;
      ctx.lineWidth = hot ? 1.8 : 1.3;
      ctx.stroke();
      ctx.globalAlpha = 1;

      const n = points.length;
      const pEnd = points[n - 1];
      const pPrev = points[n - 4] ?? points[n - 2];
      const angle = Math.atan2(pEnd.y - pPrev.y, pEnd.x - pPrev.x);
      ctx.save();
      ctx.translate(pEnd.x, pEnd.y);
      ctx.rotate(angle);
      ctx.globalAlpha = dim ? 0.2 : 0.75;
      ctx.fillStyle = hot ? 'rgba(232, 122, 78, 0.9)' : T.conn;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -4);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    });

    if (selectedPath) {
      const poly = pathPolysRef.current.find(p => p.path.id === selectedPath.id);
      if (poly && poly.points.length > 1) {
        ctx.save();
        ctx.strokeStyle = selectedPath.color;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2.2;
        ctx.shadowBlur = 14;
        ctx.shadowColor = selectedPath.color;
        ctx.beginPath();
        ctx.moveTo(poly.points[0].x, poly.points[0].y);
        for (let i = 1; i < poly.points.length; i++) ctx.lineTo(poly.points[i].x, poly.points[i].y);
        ctx.stroke();
        ctx.restore();
      }
    }

    const sp = speedRef.current;
    const dt = (advanceMs / 1000) * sp;
    particlesRef.current.forEach(p => {
      const poly = pathPolysRef.current[p.pathIndex];
      if (!poly || poly.total <= 0) return;
      const pathDef = INFRASTRUCTURE_DATA.requestPaths[p.pathIndex];
      if (selectedPathRef.current !== 'all' && pathDef.id !== selectedPathRef.current) return;

      p.dist = (p.dist + p.speed * dt) % poly.total;
      const pos = pointAtLength(poly.points, poly.cumulative, p.dist);

      p.trail.unshift({ x: pos.x, y: pos.y });
      if (p.trail.length > 16) p.trail.pop();

      for (let i = p.trail.length - 1; i >= 1; i--) {
        const t = 1 - i / p.trail.length;
        ctx.globalAlpha = t * 0.5;
        ctx.fillStyle = pathDef.color;
        ctx.beginPath();
        ctx.arc(p.trail[i].x, p.trail[i].y, 1.2 + t * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.shadowColor = pathDef.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = pathDef.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      ctx.globalAlpha = 1;
    });
  }, [layout, connections]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const delta = Math.min(now - last, 64);
      last = now;
      ctx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
      draw(ctx, delta);
      raf = requestAnimationFrame(frame);
    };

    if (reduced) {
      ctx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
      draw(ctx, 0);
      return;
    }

    let running = true;
    const onVisibility = () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!document.hidden && isPlayingRef.current && !raf && running) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (isPlayingRef.current) raf = requestAnimationFrame(frame);
    return () => {
      running = false;
      document.removeEventListener('visibilitychange', onVisibility);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [draw, isPlaying, selectedPathId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dprRef.current = dpr;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={`system-map system-map--flow ${className}`}>
      <div ref={wrapRef} className="flow-canvas-wrap" style={canvasHeight ? { height: `${canvasHeight}px` } : undefined}>
        <canvas
          ref={canvasRef}
          className="flow-canvas"
          role="img"
          aria-label="Animated request flow map. Paths travel from edge services through internal services. Select a path from the filter to isolate it, or activate a service to inspect it."
        />

        <div className="flow-overlay">
          {layout.tiers.map((tier, i) => {
            const zone = INFRASTRUCTURE_DATA.zones[i];
            if (!zone) return null;
            return (
              <div
                key={tier.id}
                className="flow-zone"
                style={{ top: tier.labelY - 13, left: 22 }}
              >
                <span className="flow-zone-icon" style={{ '--zone-color': zone.color } as React.CSSProperties}>
                  <Icon name={ZONE_ICONS[zone.id] ?? 'stack'} size={13} weight="regular" aria-hidden="true" />
                </span>
                <span className="flow-zone-label">{zone.label}</span>
                <span className="flow-zone-sub">{zone.subtitle}</span>
              </div>
            );
          })}

          {layout.pills.map(pill => {
            const service = serviceIndex.map.get(pill.id);
            if (!service) return null;
            const h = healthRef.current[pill.id];
            return (
              <button
                key={pill.id}
                type="button"
                className="flow-node"
                style={{
                  left: pill.x,
                  top: pill.y,
                  width: pill.w,
                  height: pill.h,
                  '--zone-color': serviceIndex.zoneColor.get(pill.id),
                } as React.CSSProperties}
                onClick={() => onServiceClick?.(service, h)}
                onMouseEnter={() => { hoverRef.current = pill.id; }}
                onMouseLeave={() => { hoverRef.current = null; }}
                onFocus={() => { hoverRef.current = pill.id; }}
                onBlur={() => { hoverRef.current = null; }}
                aria-label={`${service.name}, ${service.type}, ${statusLabel(h)}`}
              >
                <span className="flow-node-icon">
                  <Icon name={SERVICE_TYPE_ICONS[service.type] ?? 'server'} size={15} weight="regular" aria-hidden="true" />
                </span>
                <span className="flow-node-text">
                  <span className="flow-node-name">{service.name}</span>
                  <span className="flow-node-type">{service.type}</span>
                </span>
                <span className="flow-node-dot" style={{ background: statusColor(h) }} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flow-controls">
        <div className="flow-controls-left">
          <button
            onClick={() => setIsPlaying(v => !v)}
            className="flow-btn"
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
          >
            {isPlaying ? <Pause size={16} weight="regular" /> : <Play size={16} weight="regular" />}
          </button>
          <button
            onClick={() => {
              particlesRef.current.forEach(p => { p.dist = Math.random() * 120; p.trail = []; });
            }}
            className="flow-btn"
            aria-label="Restart particles"
          >
            <ArrowCounterClockwise size={16} weight="regular" />
          </button>

          <div className="flow-speed">
            <Lightning size={12} weight="regular" style={{ color: 'var(--map-muted)' }} aria-hidden="true" />
            <input
              type="range"
              min="0.25"
              max="2"
              step="0.25"
              value={speed}
              onChange={e => setSpeed(parseFloat(e.target.value))}
              className="flow-speed-slider"
              aria-label="Animation speed"
            />
            <span className="flow-speed-label">{speed.toFixed(1)}×</span>
          </div>
        </div>

        <div className="flow-controls-right">
          <label className="flow-inspect">
            <span className="flow-inspect-label">Inspect</span>
            <select
              className="flow-path-select"
              aria-label="Open service details"
              value=""
              onChange={e => {
                const id = e.target.value;
                if (!id) return;
                const service = INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === id);
                if (service && onServiceClick) onServiceClick(service, healthRef.current[service.id]);
                e.currentTarget.value = '';
              }}
            >
              <option value="">Service…</option>
              {INFRASTRUCTURE_DATA.zones.map(zone => (
                <optgroup key={zone.id} label={zone.label}>
                  {zone.services.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <CaretDown size={12} weight="bold" className="flow-inspect-caret" aria-hidden="true" />
          </label>

          <select
            value={selectedPathId}
            onChange={e => setSelectedPathId(e.target.value)}
            className="flow-path-select"
            aria-label="Highlight a request path"
          >
            <option value="all">All Flows</option>
            {INFRASTRUCTURE_DATA.requestPaths.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flow-legend" role="list" aria-label="Request paths">
        {INFRASTRUCTURE_DATA.requestPaths.map(path => {
          const active = selectedPathId === 'all' || selectedPathId === path.id;
          return (
            <button
              key={path.id}
              type="button"
              role="listitem"
              className={`flow-legend-item ${active ? '' : 'flow-legend-item--dimmed'}`}
              onClick={() => setSelectedPathId(prev => (prev === path.id ? 'all' : path.id))}
              aria-pressed={selectedPathId === path.id}
              style={{ '--path-color': path.color } as React.CSSProperties}
            >
              <span className="flow-legend-color" aria-hidden="true" />
              <span className="flow-legend-label">{path.label}</span>
              <span className="flow-legend-steps">{path.steps.length} hops</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}