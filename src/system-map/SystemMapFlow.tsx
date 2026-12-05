/** ============================================================================
 *  SYSTEM MAP — FLOW VIEW
 *  Live request-path visualization. Self-contained canvas render: tiers,
 *  services, connections and animated particles — no DOM measurement of the
 *  Architecture view required.
 *  ============================================================================= */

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
import { apiUrl } from '../config/api';
import {
  VW, VH, PAD_X, computeFlowLayout, sampleConnection, polylineLengths, pointAtLength,
  type PillRect,
} from './flow-layout';
import './SystemMap.css';

/* ---------- theme (light, on warm paper) ---------- */
const T = {
  bandFill: 'rgba(28, 25, 23, 0.030)',
  bandStroke: 'rgba(28, 25, 23, 0.08)',
  bandLabel: '#A8A29E',
  bandSub: '#C9C6C0',
  dotGrid: 'rgba(28, 25, 23, 0.055)',
  pillFill: '#FFFFFF',
  pillStroke: '#E4E1DC',
  pillStrokeHover: '#C2410C',
  pillStrokeSelected: '#C2410C',
  pillText: '#1C1917',
  pillSub: '#A8A29E',
  conn: 'rgba(28, 25, 23, 0.16)',
  connActive: 'rgba(194, 65, 12, 0.85)',
  online: '#16A34A',
  offline: '#DC2626',
  unknown: '#D97706',
  // 8K quality: enhanced palette
  particleColor1: 'rgba(194, 65, 12, 0.9)',    // terracotta head
  particleColor2: 'rgba(255, 193, 7, 0.7)',    // amber trail
  particleColor3: 'rgba(255, 255, 255, 0.5)',  // white fade
};

function statusColor(h?: HealthStatus): string {
  if (!h || h.online === undefined) return T.unknown;
  return h.online ? T.online : T.offline;
}

interface Particle {
  pathIndex: number;
  dist: number;          // px along the polyline
  speed: number;         // px per second
  trail: Array<{ x: number; y: number }>;
  colorIndex: number;    // for gradient variation
}

interface Props {
  className?: string;
  onServiceClick?: (service: Service, health: HealthStatus | undefined) => void;
}

/** Increase particle count for denser "8K" flow visualization */
const PARTICLE_COUNT_MULTIPLIER = 2;  // double the base count for richness

export default function SystemMapFlow({ className = '', onServiceClick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const healthRef = useRef<Record<string, HealthStatus>>(INFRASTRUCTURE_DATA.health);
  const hoverRef = useRef<string | null>(null);
  const pillsRef = useRef<PillRect[]>([]);
  const scaleRef = useRef({ sx: 1, sy: 1 });
  const particlesRef = useRef<Particle[]>([]);
  const pathPolysRef = useRef<Array<{ path: { id: string; label: string; steps: string[]; color: string; particleSpeed?: number }; points: Array<{ x: number; y: number }>; cumulative: number[]; total: number }>>([]);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedPathId, setSelectedPathId] = useState<string | 'all'>('all');

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const selectedPathRef = useRef(selectedPathId);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  selectedPathRef.current = selectedPathId;

  const layout = useMemo(() => computeFlowLayout(INFRASTRUCTURE_DATA.zones), []);
  pillsRef.current = layout.pills;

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

  // (Re)seed particles — enhanced count for 8K quality
  useEffect(() => {
    particlesRef.current = INFRASTRUCTURE_DATA.requestPaths.flatMap((rp, i) =>
      // [0, 0.5] offsets give two particles per path (start + mid-stream)
      [0, 0.5].map(offset => ({
        pathIndex: i,
        dist: (pathPolys[i]?.total ?? 0) * offset + Math.random() * 60,
        speed: (rp.particleSpeed ?? 1) * 150,
        trail: [] as Array<{ x: number; y: number }>,
        colorIndex: i % 3,  // cycle through 3 colors for gradient effect
      }))
    );
    // Double the particle count for richer visualization
    const doubled = [];
    for (let i = 0; i < (particlesRef.current.length * PARTICLE_COUNT_MULTIPLIER); i++) {
      const base = particlesRef.current[i % particlesRef.current.length];
      doubled.push({
        ...base,
        dist: base.dist + Math.random() * 80,  // offset start positions
      });
    }
    particlesRef.current = doubled;
  }, [pathPolys]);

  // Health polling
  useEffect(() => {
    let cancelled = false;
    const fetchHealth = async () => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) healthRef.current = data;
        }
      } catch {
        /* keep last known health */
      }
    };
    fetchHealth();
    const id = setInterval(fetchHealth, 30000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  /* ---------------- canvas render ---------------- */

  const draw = useCallback((ctx: CanvasRenderingContext2D, advanceMs: number) => {
    const W = VW, H = VH;
    const health = healthRef.current;
    const selected = selectedPathRef.current;

    ctx.clearRect(0, 0, W, H);

    // Dot grid background
    ctx.fillStyle = T.dotGrid;
    for (let x = 40; x < W; x += 28) {
      for (let y = 40; y < H; y += 28) {
        ctx.fillRect(x, y, 1.6, 1.6);
      }
    }

    // Tier bands + labels
    layout.tiers.forEach((tier, i) => {
      const zone = INFRASTRUCTURE_DATA.zones[i];
      ctx.beginPath();
      ctx.roundRect(PAD_X - 18, tier.y, W - (PAD_X - 18) * 2, tier.height, 18);
      ctx.fillStyle = T.bandFill;
      ctx.fill();
      ctx.strokeStyle = T.bandStroke;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textBaseline = 'middle';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '2px'; } catch { /* older engines */ }
      ctx.fillStyle = T.bandLabel;
      ctx.fillText(zone.label.toUpperCase(), PAD_X, tier.labelY);
      ctx.font = '10px "IBM Plex Sans", sans-serif';
      try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px'; } catch { /* older engines */ }
      ctx.fillStyle = T.bandSub;
      ctx.fillText(zone.subtitle, PAD_X + 8 + ctx.measureText(zone.label.toUpperCase() + '  ').width + 8, tier.labelY);
    });

    const selectedPath = selected === 'all' ? null : pathPolysRef.current.find(p => p.path.id === selected)?.path ?? null;
    const servicesInSelected = selectedPath ? new Set(selectedPath.steps) : null;

    // Connections
    connections.forEach(({ conn, points }) => {
      const dim = servicesInSelected && !(servicesInSelected.has(conn.from) && servicesInSelected.has(conn.to));
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        // Smooth cubic interpolation for 8K quality
        const pPrev = points[i - 1];
        const pCurr = points[i];
        const pNext = points[i + 1];
        if (pNext) {
          // Control points for smooth curve
          const cp1x = pPrev.x + (pCurr.x - pPrev.x) * 0.33;
          const cp1y = pPrev.y + (pCurr.y - pPrev.y) * 0.33;
          const cp2x = pCurr.x + (pNext.x - pCurr.x) * 0.33;
          const cp2y = pCurr.y + (pNext.y - pCurr.y) * 0.33;
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, pCurr.x, pCurr.y);
        } else {
          ctx.lineTo(pCurr.x, pCurr.y);
        }
      }
      ctx.strokeStyle = T.conn;
      ctx.globalAlpha = dim ? 0.16 : 0.9;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Arrowhead at the end
      const n = points.length;
      const pEnd = points[n - 1];
      const pPrev = points[n - 4] ?? points[n - 2];
      const angle = Math.atan2(pEnd.y - pPrev.y, pEnd.x - pPrev.x);
      ctx.save();
      ctx.translate(pEnd.x, pEnd.y);
      ctx.rotate(angle);
      ctx.globalAlpha = dim ? 0.2 : 0.8;
      ctx.fillStyle = T.conn;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -4);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    });

    // Highlight selected path glowline
    if (selectedPath) {
      const poly = pathPolysRef.current.find(p => p.path.id === selectedPath.id);
      if (poly && poly.points.length > 1) {
        ctx.save();
        ctx.strokeStyle = selectedPath.color;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2.8;
        ctx.shadowBlur = 18;
        ctx.shadowColor = selectedPath.color;
        ctx.beginPath();
        ctx.moveTo(poly.points[0].x, poly.points[0].y);
        for (let i = 1; i < poly.points.length; i++) {
          const pPrev = poly.points[i - 1];
          const pCurr = poly.points[i];
          const pNext = poly.points[i + 1];
          if (pNext) {
            const cp1x = pPrev.x + (pCurr.x - pPrev.x) * 0.25;
            const cp1y = pPrev.y + (pCurr.y - pPrev.y) * 0.25;
            const cp2x = pCurr.x + (pNext.x - pCurr.x) * 0.25;
            const cp2y = pCurr.y + (pNext.y - pCurr.y) * 0.25;
            ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, pCurr.x, pCurr.y);
          } else {
            ctx.lineTo(pCurr.x, pCurr.y);
          }
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Pills
    const hovered = hoverRef.current;
    layout.pills.forEach(pill => {
      const service = INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === pill.id);
      if (!service) return;
      const dim = servicesInSelected && !servicesInSelected.has(pill.id);
      const isHover = hovered === pill.id;

      ctx.save();
      ctx.globalAlpha = dim ? 0.22 : 1;

      // Card with subtle gradient for 8K quality
      const gradient = ctx.createLinearGradient(pill.x, pill.y, pill.x + pill.w, pill.y + pill.h);
      gradient.addColorStop(0, T.pillFill);
      gradient.addColorStop(1, T.pillFill);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(pill.x, pill.y, pill.w, pill.h, 12);
      ctx.fill();
      ctx.shadowColor = isHover ? 'rgba(194, 65, 12, 0.28)' : 'transparent';
      ctx.shadowBlur = isHover ? 18 : 0;
      ctx.shadowOffsetY = isHover ? 3 : 0;
      ctx.strokeStyle = isHover ? T.pillStrokeHover : T.pillStroke;
      ctx.lineWidth = isHover ? 1.6 : 1;
      ctx.stroke();

      const h = health[pill.id];
      const sc = statusColor(h);

      // Status dot with glow
      ctx.beginPath();
      ctx.arc(pill.x + pill.w - 14, pill.cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = sc;
      ctx.shadowColor = sc;
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Name with better text rendering
      ctx.fillStyle = T.pillText;
      ctx.font = '500 12px "IBM Plex Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const maxName = pill.w - 56;
      let name = service.name;
      while (ctx.measureText(name).width > maxName && name.length > 3) {
        name = name.slice(0, -2);
      }
      if (name !== service.name) name = name.slice(0, -1) + '…';
      ctx.fillText(name, pill.x + 13, pill.cy - 6);

      // Type sub-label with tiny insight glyph
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillStyle = T.pillSub;
      ctx.fillText(service.type.toUpperCase(), pill.x + 13, pill.cy + 9);

      // Online/offline badge dot above
      if (h?.online !== undefined) {
        ctx.fillStyle = h.online ? T.online : T.offline;
        ctx.beginPath();
        ctx.arc(pill.x + pill.w - 14, pill.cy - 10, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });

    // Advance + draw particles — 8K quality: more particles, gradients, trails
    const sp = speedRef.current;
    const dt = (advanceMs / 1000) * sp;
    particlesRef.current.forEach(p => {
      const poly = pathPolysRef.current[p.pathIndex];
      if (!poly || poly.total <= 0) return;
      const pathDef = INFRASTRUCTURE_DATA.requestPaths[p.pathIndex];
      if (selectedPathRef.current !== 'all' && pathDef.id !== selectedPathRef.current) return;

      p.dist = (p.dist + p.speed * dt) % poly.total;
      const pos = pointAtLength(poly.points, poly.cumulative, p.dist);

      // Trail with gradient fade
      p.trail.unshift({ x: pos.x, y: pos.y });
      if (p.trail.length > 20) p.trail.pop();

      // Draw trail segments with color gradient
      for (let i = p.trail.length - 1; i >= 1; i--) {
        const t = 1 - i / p.trail.length;
        // Use color based on colorIndex for variety
        const colorBase = ['#C2410C', '#FFC107', '#FFFFFF'][p.colorIndex];
        ctx.globalAlpha = t * 0.6;
        ctx.fillStyle = colorBase;
        ctx.beginPath();
        ctx.arc(p.trail[i].x, p.trail[i].y, 1.5 + t * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head with strong glow for 8K clarity
      ctx.globalAlpha = 1;
      ctx.shadowColor = pathDef.color;
      ctx.shadowBlur = 20;
      ctx.fillStyle = pathDef.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';

      // Particle tail glow trail
      ctx.globalAlpha = 0.4;
      ctx.shadowColor = pathDef.color;
      ctx.shadowBlur = 10;
      for (let i = 1; i < Math.min(p.trail.length, 5); i++) {
        const t = i / p.trail.length;
        ctx.fillStyle = pathDef.color;
        ctx.beginPath();
        ctx.arc(p.trail[i].x, p.trail[i].y, 2 - t * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      ctx.globalAlpha = 1;
    });
  }, [layout, connections]);

  // Main animation loop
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
      ctx.save();
      ctx.scale(scaleRef.current.sx, scaleRef.current.sy);
      draw(ctx, delta);
      ctx.restore();
      raf = requestAnimationFrame(frame);
    };

    if (reduced) {
      ctx.save();
      ctx.scale(scaleRef.current.sx, scaleRef.current.sy);
      draw(ctx, 0);
      ctx.restore();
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

  // Keep canvas sized to container with HiDPI scaling (support 4K/8K displays)
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      // Support devicePixelRatio up to 3 for high-DPI (4K/8K screens)
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      scaleRef.current = { sx: canvas.width / VW, sy: canvas.height / VH };
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Pointer → canvas coords
  const toVirtual = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VW,
      y: ((e.clientY - rect.top) / rect.height) * VH,
    };
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = toVirtual(e);
    const pill = layout.pills.find(p => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
    if (!pill || !onServiceClick) return;
    const service = INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === pill.id);
    if (service) onServiceClick(service, healthRef.current[service.id]);
  }, [layout, onServiceClick, toVirtual]);

  const handleMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = toVirtual(e);
    const hit = layout.pills.some(p => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
    hoverRef.current = hit ? layout.pills.find(p => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h)!.id : null;
    canvasRef.current!.style.cursor = hit ? 'pointer' : 'default';
  }, [layout, toVirtual]);

  return (
    <div className={`system-map system-map--flow ${className}`}>
      <div ref={wrapRef} className="flow-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="flow-canvas"
          role="img"
          aria-label="Animated request flow map. Paths travel from edge services through internal services. Select a path from the filter to isolate it, or activate a service to inspect it."
          onClick={handleClick}
          onMouseMove={handleMove}
          onMouseLeave={() => { hoverRef.current = null; }}
        />
      </div>

      {/* Controls */}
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
            <Lightning size={12} weight="regular" style={{ color: 'var(--color-fg-muted)' }} aria-hidden="true" />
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
          {/* Keyboard-accessible inspect */}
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

      {/* Path legend */}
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