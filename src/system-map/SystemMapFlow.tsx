/** ============================================================================
 *  SYSTEM MAP — FLOW VIEW
 *  Animated request paths with particles on the architecture diagram
 *  Canvas-based for smooth 60fps particle animation
 *  ============================================================================ */

import { useRef, useEffect, useState, useMemo } from 'react';
import {
  Play,
  Pause,
  ArrowCounterClockwise,
  CaretRight,
  Lightning,
} from '@phosphor-icons/react';
import type { RequestPath, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA, getServiceById } from '../data/infrastructure';
import { apiUrl } from '../config/api';
import './SystemMap.css';

// --- Particle class ---
class FlowParticle {
  path: RequestPath;
  progress: number;
  speed: number;
  color: string;
  size: number;
  trail: Array<{ x: number; y: number; opacity: number }>;

  constructor(path: RequestPath, color: string) {
    this.path = path;
    this.progress = Math.random(); // Random start position
    this.speed = (path.particleSpeed || 1) * 0.0008; // Base speed
    this.color = color;
    this.size = 4;
    this.trail = [];
  }

  update(deltaTime: number, pathPoints: Array<{ x: number; y: number }>) {
    this.progress += this.speed * deltaTime;
    if (this.progress >= 1) {
      this.progress = 0;
      this.trail = [];
    }

    // Get position along path
    const idx = Math.min(Math.floor(this.progress * (pathPoints.length - 1)), pathPoints.length - 2);
    const t = (this.progress * (pathPoints.length - 1)) % 1;
    const p1 = pathPoints[idx];
    const p2 = pathPoints[idx + 1];
    const x = p1.x + (p2.x - p1.x) * t;
    const y = p1.y + (p2.y - p1.y) * t;

    // Update trail
    this.trail.unshift({ x, y, opacity: 1 });
    this.trail = this.trail.slice(0, 8).map(p => ({ ...p, opacity: p.opacity * 0.85 }));

    return { x, y };
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Draw trail
    this.trail.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, this.size * (1 - i * 0.1), 0, Math.PI * 2);
      ctx.fillStyle = `${this.color}${Math.round(p.opacity * 255).toString(16).padStart(2, '0')}`;
      ctx.fill();
    });

    // Draw head
    const head = this.trail[0];
    if (head) {
      ctx.beginPath();
      ctx.arc(head.x, head.y, this.size, 0, Math.PI * 2);
      const gradient = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, this.size * 3);
      gradient.addColorStop(0, this.color);
      gradient.addColorStop(1, `${this.color}00`);
      ctx.fillStyle = gradient;
      ctx.fill();
    }
  }
}

// --- Path computation (shared with architecture view) ---
function computePathPoints(
  path: RequestPath,
  servicePositions: Map<string, { x: number; y: number }>
): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < path.steps.length - 1; i++) {
    const from = servicePositions.get(path.steps[i]);
    const to = servicePositions.get(path.steps[i + 1]);
    if (!from || !to) continue;

    const steps = 20;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      // Curved path
      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2 - 60 * Math.sin(t * Math.PI); // Arc upward
      const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * midX + t ** 2 * to.x;
      const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * midY + t ** 2 * to.y;
      points.push({ x, y });
    }
  }

  return points;
}

interface Props {
  className?: string;
  servicePositions?: Map<string, { x: number; y: number }>;
  dimensions?: { width: number; height: number };
}

export default function SystemMapFlow({
  className = '',
  servicePositions,
  dimensions,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const lastTimeRef = useRef<number>(0);
  const particlesRef = useRef<FlowParticle[]>([]);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedPathId, setSelectedPathId] = useState<string | 'all'>('all');
  const [health, setHealth] = useState<Record<string, HealthStatus>>(INFRASTRUCTURE_DATA.health);

  // Compute path points
  const pathPointsMap = useMemo(() => {
    const map = new Map<string, Array<{ x: number; y: number }>>();
    if (!servicePositions) return map;

    INFRASTRUCTURE_DATA.requestPaths.forEach(path => {
      map.set(path.id, computePathPoints(path, servicePositions));
    });
    return map;
  }, [servicePositions]);

  // Initialize particles
  useEffect(() => {
    if (!servicePositions) return;
    particlesRef.current = INFRASTRUCTURE_DATA.requestPaths.map(path =>
      new FlowParticle(path, path.color)
    );
  }, [servicePositions]);

  // Health polling
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          setHealth(data);
        }
      } catch {
        // Use static
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  // Animation loop
  useEffect(() => {
    if (!isPlaying) return;

    const animate = (time: number) => {
      const deltaTime = time - lastTimeRef.current;
      lastTimeRef.current = time;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw paths (subtle)
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      INFRASTRUCTURE_DATA.requestPaths.forEach(path => {
        const points = pathPointsMap.get(path.id);
        if (!points || points.length < 2) return;

        const isSelected = selectedPathId !== 'all' && selectedPathId !== path.id;
        if (isSelected) return;

        const fromHealth = health[path.steps[0]]?.online;
        const toHealth = health[path.steps[path.steps.length - 1]]?.online;
        const isHealthy = fromHealth && toHealth;

        ctx.strokeStyle = isHealthy ? `${path.color}40` : `${path.color}15`;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.stroke();
      });

      // Draw particles
      particlesRef.current.forEach(particle => {
        const points = pathPointsMap.get(particle.path.id);
        if (!points) return;

        const isSelected = selectedPathId !== 'all' && selectedPathId !== particle.path.id;
        if (isSelected) return;

        particle.update(deltaTime * speed, points);
        particle.draw(ctx);
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    lastTimeRef.current = performance.now();
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, speed, selectedPathId, health, pathPointsMap, servicePositions]);

  // Canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dimensions) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = dimensions.width * dpr;
    canvas.height = dimensions.height * dpr;
    canvas.style.width = `${dimensions.width}px`;
    canvas.style.height = `${dimensions.height}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, [dimensions]);

  return (
    <div className={`system-map system-map--flow ${className}`} style={{ position: 'relative', width: '100%', height: '100%', minHeight: '500px' }}>
      <canvas
        ref={canvasRef}
        className="flow-canvas"
        aria-label="Animated request flow visualization"
      />

      {/* Controls */}
      <div className="flow-controls">
        <div className="flow-controls-left">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flow-btn"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={16} weight="regular" /> : <Play size={16} weight="regular" />}
          </button>
          <button
            onClick={() => {
              particlesRef.current.forEach(p => { p.progress = Math.random(); p.trail = []; });
            }}
            className="flow-btn"
            aria-label="Restart"
          >
            <ArrowCounterClockwise size={16} weight="regular" />
          </button>

          <div className="flow-speed">
            <Lightning size={12} weight="regular" style={{ color: 'var(--color-fg-muted)' }} />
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
            <span className="flow-speed-label">{speed.toFixed(1)}x</span>
          </div>
        </div>

        <div className="flow-controls-right">
          <select
            value={selectedPathId}
            onChange={e => setSelectedPathId(e.target.value)}
            className="flow-path-select"
            aria-label="Select flow path"
          >
            <option value="all">All Flows</option>
            {INFRASTRUCTURE_DATA.requestPaths.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Path legend */}
      <div className="flow-legend">
        {INFRASTRUCTURE_DATA.requestPaths.map(path => (
          <div
            key={path.id}
            className={`flow-legend-item ${selectedPathId !== 'all' && selectedPathId !== path.id ? 'flow-legend-item--dimmed' : ''}`}
            style={{ '--path-color': path.color } as React.CSSProperties}
          >
            <span className="flow-legend-color" />
            <span className="flow-legend-label">{path.label}</span>
            <span className="flow-legend-services">
              {path.steps.map((s, i) => (
                <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {getServiceById(s)?.name || s}
                  {i < path.steps.length - 1 && <CaretRight size={10} weight="regular" style={{ color: 'var(--color-fg-subtle)' }} />}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}