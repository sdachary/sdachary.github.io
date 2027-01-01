/** ============================================================================
 *  SYSTEM MAP — GRAPH VIEW
 *  The system as a 3D circuit board: a platform per tier, a block per service,
 *  traces between them. Turn it, follow a request, or pull the plug.
 *  The drawing is on canvas; every service is a real button positioned over it.
 *  ============================================================================ */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA } from '../data/infrastructure';
import { SERVICE_TYPE_ICONS } from './service-icons';
import { along, blastRadius, layoutBoard, project, route, type Camera, type Projected, type Vec } from './graph-model';
import './SystemMapGraph.css';

const { zones, connections, requestPaths } = INFRASTRUCTURE_DATA;
const SERVICES = zones.flatMap(z => z.services.map(s => ({ service: s, zone: z })));
const BY_ID = new Map(SERVICES.map(s => [s.service.id, s]));
const DEGREE = new Map(
  SERVICES.map(({ service }) => [service.id, connections.filter(c => c.from === service.id || c.to === service.id).length])
);

const HOME_YAW = -0.3;
const homeYaw = (width: number) => (width < 560 ? -0.16 : HOME_YAW);
const homePitch = (width: number) => (width < 560 ? 0.98 : 0.66);
const ORIGIN: Vec = { x: 0, y: 0, z: 0 };
const HOP_MS = 1600;
const FAIL = '#B91C1C';
const ACCENT = '#C2410C';
/** Half the footprint of a service block, and the thickness of a platform. */
const HALF = 0.16;
/** How far a block rises when pointed at. */
const LIFT = 0.08;
const SLAB = 0.08;
/** The more a service is connected, the taller it stands. */
const heightOf = (id: string) => Math.min(0.13 + DEGREE.get(id)! * 0.05, 0.5);

/** Faces of a block or platform: top, then the two shades its sides take. */
type Skin = { top: string; light: string; dark: string; edge: string };
const SKINS: Record<'plain' | 'hub' | 'picked' | 'down' | 'degraded' | 'platform', Skin> = {
  plain: { top: '#FFFFFF', light: '#E7E5E0', dark: '#CFCAC1', edge: '#57534E' },
  hub: { top: '#35302D', light: '#292524', dark: '#161412', edge: '#161412' },
  picked: { top: '#C2410C', light: '#9A3412', dark: '#762A0F', edge: '#762A0F' },
  down: { top: '#B91C1C', light: '#991B1B', dark: '#741515', edge: '#741515' },
  degraded: { top: '#FEF3C7', light: '#FDE68A', dark: '#EBCB62', edge: '#B45309' },
  platform: { top: '#FFFFFF', light: '#E7E5E0', dark: '#D6D3CD', edge: '#BDB8AF' },
};

/** A colour part-way between two #RRGGBB colours. */
function mix(a: string, b: string, t: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map(i => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Positions and platforms, for a wide screen or a tall one. */
function buildScene(tall: boolean) {
  const layout = layoutBoard(zones, tall);
  const corners = [...layout.zones.values()].flatMap(p =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: p.x + (i * p.w) / 2, y: 0, z: p.z + (j * p.d) / 2 }))
  );
  return { layout, corners };
}
const WIDE = buildScene(false);
const TALL = buildScene(true);
const sceneFor = (width: number) => (width < 560 ? TALL : WIDE);

const ZONE_NAMES: Record<string, string> = { edge: 'Edge', data: 'Data', ai: 'AI', dns: 'DNS', external: 'External', home: 'Home' };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const nameOf = (id: string) => BY_ID.get(id)?.service.name ?? id;
const list = (ids: Set<string>) => [...ids].map(nameOf).join(', ');

interface Props {
  className?: string;
  health?: Record<string, HealthStatus>;
  onServiceClick?: (service: Service, health: HealthStatus | undefined) => void;
}

export default function SystemMapGraph({ className = '', health = INFRASTRUCTURE_DATA.health, onServiceClick }: Props) {
  const reduced = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pulled, setPulled] = useState<string | null>(null);
  const [tour, setTour] = useState<{ id: string; hop: number } | null>(null);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [spinning, setSpinning] = useState(!reduced);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeEls = useRef(new Map<string, HTMLButtonElement>());
  const zoneEls = useRef(new Map<string, HTMLButtonElement>());
  const cam = useRef<Camera>({ yaw: HOME_YAW, pitch: homePitch(1280), zoom: 1, target: { ...ORIGIN } });
  const userZoom = useRef(1);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const lock = useRef({ id: '', at: 0 });
  // Hold still while a mouse is over the map, so nothing moves out from under it.
  const mouseOver = useRef(false);

  const impact = useMemo(() => (pulled ? blastRadius(pulled, connections) : null), [pulled]);
  const path = tour ? requestPaths.find(p => p.id === tour.id)! : null;

  // The draw loop reads the latest state from here without restarting.
  const view = useRef({ selected, hovered, pulled, impact, tour, path, zoneId, query, spinning, health, hopStarted: 0 });
  Object.assign(view.current, { selected, hovered, pulled, impact, tour, path, zoneId, query, spinning, health });
  // Each block eases toward its height, so the board can rise, sink and lift.
  const heights = useRef(new Map<string, number>());
  const fades = useRef(new Map<string, number>());
  // Drag speed that carries on after release.
  const fling = useRef(0);
  const pulledAt = useRef(0);
  useEffect(() => { pulledAt.current = performance.now(); }, [pulled]);

  const reset = () => {
    setSelected(null);
    setPulled(null);
    setTour(null);
    setZoneId(null);
    setQuery('');
    userZoom.current = 1;
    const width = stageRef.current?.clientWidth ?? 1280;
    Object.assign(cam.current, { yaw: homeYaw(width), pitch: homePitch(width) });
    setSpinning(!reduced);
  };

  const pick = (id: string) => {
    setTour(null);
    setZoneId(null);
    setSelected(id);
    // While simulating, clicking another service moves the failure there.
    if (pulled) setPulled(id);
  };

  const startTour = (id: string) => {
    setSelected(null);
    setPulled(null);
    setZoneId(null);
    setQuery('');
    view.current.hopStarted = performance.now();
    setTour(tour?.id === id ? null : { id, hop: 0 });
  };

  const stepTour = () => {
    view.current.hopStarted = performance.now();
    setTour(t => {
      if (!t) return t;
      const hops = requestPaths.find(p => p.id === t.id)!.steps.length - 1;
      return { ...t, hop: (t.hop + 1) % hops };
    });
  };

  useEffect(() => {
    if (!tour || reduced) return;
    const id = window.setTimeout(stepTour, HOP_MS);
    return () => window.clearTimeout(id);
  }, [tour, reduced]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!stage || !canvas || !ctx) return;

    let width = 0;
    let height = 0;
    // Fit the discs to the canvas for the angle they are seen from.
    let fit = { unit: 0, dy: 0 };
    // reserveX and reserveY are the parts of the canvas the detail card covers.
    const refit = (ease: number, reserveX: number, reserveY: number) => {
      let minX = 0;
      let maxX = 0;
      let minY = 0;
      let maxY = 0;
      const probe = { yaw: cam.current.yaw, pitch: cam.current.pitch, zoom: 1, target: ORIGIN };
      for (const point of sceneFor(width).corners) {
        const p = project(point, probe, 0, 0, 1);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y - 0.4);
        maxY = Math.max(maxY, p.y);
      }
      // Room for the search bar above and the captions below.
      const top = 62;
      const bottom = Math.max(68, reserveY + 30);
      const halfX = Math.max(-minX, maxX) + 0.04;
      const unit = Math.min(((width - reserveX) / 2 - 14) / halfX, (height - top - bottom) / (maxY - minY));
      const dy = top + (height - top - bottom) / 2 - ((minY + maxY) / 2) * unit - height / 2;
      const k = fit.unit ? ease : 1;
      fit = { unit: fit.unit + (unit - fit.unit) * k, dy: fit.dy + (dy - fit.dy) * k };
    };
    let sized = false;
    let phase = 0;
    let frame = 0;
    let visible = true;
    let last = performance.now();
    // Set when the map is first on screen, so visitors see the board power on.
    let born = Number.POSITIVE_INFINITY;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!sized) Object.assign(cam.current, { yaw: homeYaw(width), pitch: homePitch(width) });
      sized = true;
      fit = { unit: 0, dy: 0 };
    };

    const draw = (now: number) => {
      const v = view.current;
      const { layout } = sceneFor(width);
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      const c = cam.current;
      if (born === Number.POSITIVE_INFINITY) {
        const rect = stage.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) born = now;
      }
      const intro = reduced ? 1 : born > now ? 0 : 1 - Math.pow(1 - clamp((now - born) / 1100, 0, 1), 3);
      const ease = reduced ? 1 : 1 - Math.pow(0.002, dt);

      // Idle, the model sways a few degrees either way, so its depth reads.
      if (v.spinning && !drag.current && !mouseOver.current && !v.hovered && !v.selected && !v.tour && !v.zoneId) {
        phase += dt;
        c.yaw += Math.cos(phase * 0.45) * 0.04 * dt;
      }

      if (!drag.current && !reduced && Math.abs(fling.current) > 0.0004) {
        c.yaw += fling.current;
        fling.current *= Math.pow(0.02, dt);
      }

      // Where the camera wants to look.
      let goal = ORIGIN;
      let goalZoom = 1;
      let t = 1;
      if (v.path && v.tour) {
        t = reduced ? 1 : clamp((now - v.hopStarted) / (HOP_MS * 0.8), 0, 1);
        const a = layout.services.get(v.path.steps[v.tour.hop])!;
        const b = layout.services.get(v.path.steps[v.tour.hop + 1])!;
        goal = along(route(a, b, v.tour.hop), t * t * (3 - 2 * t));
        goalZoom = 1.35;
      } else if (v.selected && !v.pulled) {
        goal = layout.services.get(v.selected)!;
        goalZoom = 1.5;
      } else if (v.zoneId) {
        const platform = layout.zones.get(v.zoneId)!;
        goal = { x: platform.x, y: 0, z: platform.z };
        goalZoom = 1.7;
      }
      c.target.x += (goal.x - c.target.x) * ease;
      c.target.y += (goal.y - c.target.y) * ease;
      c.target.z += (goal.z - c.target.z) * ease;
      c.zoom += (goalZoom * userZoom.current - c.zoom) * ease;

      // Keep the focus clear of the detail card.
      const carded = Boolean(v.selected || v.tour);
      const wide = width >= 720;
      const cardHeight = carded && !wide ? stage.querySelector<HTMLElement>('.cg-card')?.offsetHeight ?? 0 : 0;
      const reserveX = carded && wide ? 290 : 0;
      refit(ease, reserveX, cardHeight);
      const cx = (width - reserveX) / 2;
      const cy = height / 2 + fit.dy;
      const unit = fit.unit;
      const at = (p: Vec) => project({ x: p.x * intro, y: p.y * intro, z: p.z * intro }, c, cx, cy, unit);

      ctx.clearRect(0, 0, width, height);

      const focus = v.selected;
      const near = new Set<string>(focus ? [focus] : []);
      for (const k of connections) {
        if (k.from === focus) near.add(k.to);
        if (k.to === focus) near.add(k.from);
      }
      const onPath = new Set(v.path?.steps);
      const isLit = (id: string) => {
        if (v.impact) return id === v.pulled || v.impact.down.has(id) || v.impact.degraded.has(id);
        if (v.path) return onPath.has(id);
        if (v.query) return nameOf(id).toLowerCase().includes(v.query.toLowerCase());
        if (v.zoneId) return BY_ID.get(id)!.zone.id === v.zoneId;
        return !focus || near.has(id);
      };
      const filtered = Boolean(v.impact || v.path || v.query || v.zoneId || focus);

      const cosY = Math.cos(c.yaw);
      const sinY = Math.sin(c.yaw);
      // Depth along the view: larger is farther, so it is painted first.
      const depth = (p: Vec) => p.x * sinY + p.z * cosY;

      // Side faces turn smoothly from lit to shaded, and darken toward the floor.
      const shade = (face: Projected[], skin: Skin, side: number) => {
        const gradient = ctx.createLinearGradient(0, Math.min(face[2].y, face[3].y), 0, Math.max(face[0].y, face[1].y));
        const colour = mix(skin.light, skin.dark, Math.min(Math.abs(side), 1));
        gradient.addColorStop(0, colour);
        gradient.addColorStop(1, mix(colour, skin.dark, 0.65));
        return gradient;
      };
      const poly = (points: Array<{ x: number; y: number }>, fill?: string | CanvasGradient, stroke?: string) => {
        ctx.beginPath();
        points.forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
      };
      const strokePath = (points: Vec[], color: string, alpha: number, w: number, dash: number[] = []) => {
        ctx.globalAlpha = alpha * intro;
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.setLineDash(dash);
        ctx.beginPath();
        points.map(at).forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      /** A box standing from `base` up to `top` (up is negative y). Returns its top face. */
      const box = (x: number, z: number, hw: number, hd: number, base: number, top: number, skin: Skin, dash: number[] = []) => {
        const corner = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
        const low = corner.map(([i, j]) => at({ x: x + i, y: base, z: z + j }));
        const high = corner.map(([i, j]) => at({ x: x + i, y: top, z: z + j }));
        const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        ctx.lineWidth = 1;
        ctx.setLineDash(dash);
        normals.forEach(([nx, nz], n) => {
          if (nx * sinY + nz * cosY >= 0) return; // faces away
          const m = (n + 1) % 4;
          poly([low[n], low[m], high[m], high[n]], shade([low[n], low[m], high[m], high[n]], skin, nx * cosY - nz * sinY), skin.edge);
        });
        poly(high, skin.top, skin.edge);
        ctx.setLineDash([]);
        return high;
      };

      // Drafting grid under everything.
      for (let g = -3.2; g <= 3.21; g += 0.4) strokePath([{ x: g, y: SLAB, z: -2.4 }, { x: g, y: SLAB, z: 2.4 }], '#1C1917', 0.045, 1);
      for (let g = -2.4; g <= 2.41; g += 0.4) strokePath([{ x: -3.2, y: SLAB, z: g }, { x: 3.2, y: SLAB, z: g }], '#1C1917', 0.045, 1);

      // Platforms, far ones first.
      const platforms = zones
        .map(zone => ({ zone, ...layout.zones.get(zone.id)! }))
        .sort((a, b) => depth({ x: b.x, y: 0, z: b.z }) - depth({ x: a.x, y: 0, z: a.z }));
      for (const p of platforms) {
        ctx.globalAlpha = intro;
        const active = v.zoneId === p.zone.id;
        box(p.x, p.z, p.w / 2, p.d / 2, SLAB, 0, active ? { ...SKINS.platform, top: '#FFF7ED', edge: ACCENT } : SKINS.platform);
        // Corner ticks, like a selection frame on a drawing.
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const x = p.x + i * (p.w / 2 - 0.05);
          const z = p.z + j * (p.d / 2 - 0.05);
          strokePath([{ x: x - i * 0.09, y: 0, z }, { x, y: 0, z }, { x, y: 0, z: z - j * 0.09 }], active ? ACCENT : '#57534E', 0.8, 1.5);
        }
      }

      // Traces run along the platforms; packets travel toward what is relied on.
      connections.forEach((k, i) => {
        const points = route(layout.services.get(k.from)!, layout.services.get(k.to)!, i);
        const broken = v.impact && (k.to === v.pulled || v.impact.down.has(k.to)) && k.onFailure !== 'none';
        const pointed = v.hovered || focus;
        const active = !v.impact && !v.path && pointed && (k.from === pointed || k.to === pointed);
        const color = broken ? (k.onFailure === 'down' ? FAIL : '#B45309') : active ? ACCENT : '#8A847C';
        const alpha = broken || active ? 1 : filtered ? 0.16 : 0.6;
        strokePath(points, color, alpha, broken || active ? 2 : 1, broken && k.onFailure === 'degraded' ? [5, 4] : []);
        if (!reduced && !broken && alpha > 0.5) {
          const u = (now / (k.type === 'async' ? 4600 : 3000) + i * 0.37) % 1;
          const q = along(points, u);
          ctx.globalAlpha = intro;
          box(q.x, q.z, 0.022, 0.022, 0, -0.035, SKINS.picked);
        }
      });

      let packet: Vec | null = null;
      if (v.path && v.tour) {
        v.path.steps.slice(1).forEach((to, i) => {
          const points = route(layout.services.get(v.path!.steps[i])!, layout.services.get(to)!, i);
          strokePath(points, ACCENT, i <= v.tour!.hop ? 1 : 0.4, i === v.tour!.hop ? 3 : 1.5, i > v.tour!.hop ? [4, 4] : []);
          if (i === v.tour!.hop) packet = along(points, t * t * (3 - 2 * t));
        });
      }

      // Blocks rise from the board in turn, sink when they fail, lift when picked.
      const spot = new Map<string, Projected>();
      const base = new Map<string, Projected>();
      const hit = new Map<string, { x: number; y: number; w: number; h: number }>();
      const failed = v.impact ? [v.pulled!, ...v.impact.down] : [];
      const blocks = SERVICES.map(({ service }, n) => ({ id: service.id, n, p: layout.services.get(service.id)! }))
        .sort((a, b) => depth(b.p) - depth(a.p));
      for (const { id, n, p } of blocks) {
        const down = failed.includes(id) && now - pulledAt.current > failed.indexOf(id) * 140;
        const degraded = Boolean(v.impact?.degraded.has(id));
        const picked = id === v.selected || (v.path && v.tour && id === v.path.steps[v.tour.hop + 1] && t > 0.9);
        const rise = reduced ? 1 : born > now ? 0 : clamp((now - born - 150 - n * 40) / 600, 0, 1);
        const target = (down ? 0.05 : heightOf(id)) + (id === v.hovered || picked ? LIFT : 0);
        const from = heights.current.get(id) ?? (reduced ? target : 0);
        const h = from + (target * (1 - Math.pow(1 - rise, 3)) - from) * (reduced ? 1 : 1 - Math.pow(0.0006, dt));
        heights.current.set(id, h);

        const skin = down ? SKINS.down : degraded ? SKINS.degraded : picked ? SKINS.picked
          : v.pulled === id ? SKINS.down : DEGREE.get(id)! >= 5 ? SKINS.hub : SKINS.plain;
        const was = fades.current.get(id) ?? 1;
        const alpha = was + ((isLit(id) ? 1 : 0.22) - was) * (reduced ? 1 : 1 - Math.pow(0.0004, dt));
        fades.current.set(id, alpha);
        ctx.globalAlpha = alpha * intro;
        // A soft contact shadow, cast down and to the right.
        for (const [spread, ink] of [[0.09, 0.035], [0.055, 0.05], [0.025, 0.07]]) {
          poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) =>
            at({ x: p.x + i * (HALF + spread) + 0.045, y: 0, z: p.z + j * (HALF + spread) - 0.045 })), `rgba(28, 25, 23, ${ink})`);
        }
        box(p.x, p.z, HALF, HALF, 0, -h, skin, degraded ? [4, 3] : []);
        // Rack slots across the front face.
        const front = p.z + (cosY > 0 ? -HALF : HALF);
        for (let y = 0.055; y < h - 0.03; y += 0.06) {
          strokePath([{ x: p.x - HALF * 0.65, y: -y, z: front }, { x: p.x + HALF * 0.25, y: -y, z: front }], skin.edge, isLit(id) ? 0.5 : 0.1, 1);
          strokePath([{ x: p.x + HALF * 0.5, y: -y, z: front }, { x: p.x + HALF * 0.65, y: -y, z: front }], ACCENT, isLit(id) ? 1 : 0.15, 2);
        }
        // A failed block leaves a wireframe of where it stood.
        if (down) {
          const full = heightOf(id);
          const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => ({ x: p.x + i * HALF, y: -full, z: p.z + j * HALF }));
          strokePath(ring, FAIL, 0.6, 1, [3, 3]);
          for (const corner of ring.slice(0, 4)) strokePath([corner, { ...corner, y: -h }], FAIL, 0.35, 1, [3, 3]);
        }
        ctx.globalAlpha = alpha * intro;
        if (v.health[id]?.online === false && !v.impact) {
          box(p.x + HALF - 0.03, p.z + HALF - 0.03, 0.025, 0.025, -h, -h - 0.045, SKINS.down);
        }
        // An inset plate on the lid, where the icon sits.
        poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at({ x: p.x + i * HALF * 0.68, y: -h, z: p.z + j * HALF * 0.68 })),
          undefined, skin === SKINS.plain ? 'rgba(28, 25, 23, 0.18)' : 'rgba(255, 255, 255, 0.35)');
        spot.set(id, at({ x: p.x, y: -h, z: p.z }));
        // The hit area covers the block from its base to its highest possible
        // lid, so it stays put while the block lifts or sinks.
        const reach: Projected[] = [];
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          for (const y of [0, -heightOf(id) - LIFT]) reach.push(at({ x: p.x + i * HALF, y, z: p.z + j * HALF }));
        }
        const xs = reach.map(q => q.x);
        const ys = reach.map(q => q.y);
        hit.set(id, { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
        base.set(id, at({ x: p.x, y: 0, z: p.z + (cosY > 0 ? -HALF : HALF) }));
      }

      if (packet) {
        const q = packet as Vec;
        ctx.globalAlpha = 1;
        box(q.x, q.z, 0.05, 0.05, -0.03, -0.13, SKINS.picked);
      }

      // Target lock: brackets close in on whatever has the visitor's attention.
      const target = v.pulled || v.hovered || v.selected;
      if (target) {
        if (lock.current.id !== target) lock.current = { id: target, at: now };
        const k = reduced ? 1 : clamp((now - lock.current.at) / 350, 0, 1);
        const top = spot.get(target)!;
        const bottom = base.get(target)!;
        const r = 30 * Math.sqrt(c.zoom) * (width < 560 ? 0.75 : 1) * (1 + (1 - k) * 0.9);
        const y0 = top.y - r * 0.8;
        const y1 = bottom.y + r * 0.25;
        ctx.globalAlpha = k;
        ctx.strokeStyle = v.pulled ? FAIL : ACCENT;
        ctx.lineWidth = 2;
        for (const [sx, y, sy] of [[-1, y0, 1], [1, y0, 1], [1, y1, -1], [-1, y1, -1]]) {
          const x = top.x + sx * r * 1.15;
          ctx.beginPath();
          ctx.moveTo(x - sx * 10, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y + sy * 10);
          ctx.stroke();
        }
      } else {
        lock.current.id = '';
      }

      // One scan across the board as it powers on.
      const scan = (now - born - 900) / 1400;
      if (!reduced && born <= now && scan > 0 && scan < 1) {
        const x = -3.2 + scan * 6.4;
        const fade = Math.sin(scan * Math.PI);
        strokePath([{ x, y: -0.02, z: -2.2 }, { x, y: -0.02, z: 2.2 }], ACCENT, fade, 1.5);
        strokePath([{ x: x - 0.08, y: -0.02, z: -2.2 }, { x: x - 0.08, y: -0.02, z: 2.2 }], ACCENT, fade * 0.3, 6);
      }
      ctx.globalAlpha = 1;

      // Place the buttons, then show only the names that do not collide.
      const boxes: Array<[number, number, number, number]> = [];
      const claim = (x: number, y: number, w: number, h: number) => {
        if (boxes.some(([l, tp, r, btm]) => x - w / 2 < r && x + w / 2 > l && y < btm && y + h > tp)) return false;
        boxes.push([x - w / 2, y, x + w / 2, y + h]);
        return true;
      };
      const small = width < 560;
      // Names must not run under a token.
      for (const [id, p] of spot) {
        if (isLit(id)) boxes.push([p.x - 11, p.y - 9, p.x + 11, p.y + 9]);
      }

      const order = SERVICES.map(({ service }) => service.id).sort((a, b) => {
        const rank = (id: string) =>
          (id === v.selected || id === v.pulled ? 100 : 0) + (isLit(id) ? 10 : 0) + spot.get(id)!.scale + (DEGREE.get(id)! / 20);
        return rank(b) - rank(a);
      });

      for (const zone of zones) {
        const el = zoneEls.current.get(zone.id);
        if (!el) continue;
        // Tagged on the near edge of its platform.
        const pf = layout.zones.get(zone.id)!;
        const edge = at({ x: pf.x, y: SLAB, z: pf.z - (cosY > 0 ? pf.d / 2 : -pf.d / 2) });
        const p = { x: edge.x, y: edge.y + 15 };
        const shown = claim(p.x, p.y - 12, el.offsetWidth || 90, 24) && !v.path && !v.impact;
        el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
        el.style.opacity = shown ? String(intro) : '0';
        el.style.visibility = shown ? 'visible' : 'hidden';
      }

      // The lid's two edges on screen, as unit vectors, so icons lie flat on it.
      const o = at(ORIGIN);
      const alongX = at({ x: 0.1, y: 0, z: 0 });
      const alongZ = at({ x: 0, y: 0, z: -0.1 });
      const span = 0.1 * unit * c.zoom;
      const flat = [alongX.x - o.x, alongX.y - o.y, alongZ.x - o.x, alongZ.y - o.y].map(n => (n / span).toFixed(3)).join(', ');

      for (const id of order) {
        const el = nodeEls.current.get(id);
        if (!el) continue;
        const p = spot.get(id)!;
        const area = hit.get(id)!;
        const lit = isLit(id);
        const size = clamp(p.scale * Math.sqrt(c.zoom) * (small ? 0.95 : 1.65), 0.7, 2.6);
        const w = Math.max(area.w * 0.86, 28);
        const h = Math.max(area.h, 28);
        const left = area.x + (area.w - w) / 2;
        el.style.transform = `translate(${left}px, ${area.y}px)`;
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.zIndex = String(200 - Math.round(depth(layout.services.get(id)!) * 30));
        el.style.opacity = String(fades.current.get(id)! * intro);
        const icon = el.firstElementChild as HTMLElement;
        icon.style.transform = `translate(${p.x - left}px, ${p.y - area.y}px) translate(-50%, -50%) matrix(${flat}, 0, 0) scale(${size})`;
        // The name stays at the foot of the block, whatever the lid is doing.
        const foot = base.get(id)!.y + 3;
        const label = el.lastElementChild as HTMLElement;
        label.style.transform = `translate(${p.x - left}px, ${foot - area.y}px) translateX(-50%)`;
        const important = id === v.selected || id === v.hovered || id === v.pulled || (!filtered && DEGREE.get(id)! >= 6);
        const named = claim(p.x, foot, nameOf(id).length * 6.6 + 8, 17) && (lit || !filtered);
        label.style.opacity = named || important ? '1' : '0';
      }

      if (visible) frame = requestAnimationFrame(draw);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    // Do no work while the map is scrolled out of view.
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      visible = entry.isIntersecting;
      if (visible) frame = requestAnimationFrame(draw);
    });
    io.observe(stage);
    frame = requestAnimationFrame(draw);

    // Pinch on a trackpad zooms; a plain wheel still scrolls the page.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      userZoom.current = clamp(userZoom.current * Math.exp(-e.deltaY * 0.01), 0.6, 2.4);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener('wheel', onWheel);
    };
  }, [reduced]);

  const rotate = (dx: number, dy: number) => {
    cam.current.yaw += dx;
    cam.current.pitch = clamp(cam.current.pitch + dy, 0.1, 1.35);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      d.moved = true;
      // Capture only once it is a drag, so plain clicks still reach buttons.
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    rotate(dx * 0.006, dy * 0.004);
    fling.current = dx * 0.0025;
    d.x = e.clientX;
    d.y = e.clientY;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return reset();
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    const turn: Record<string, [number, number]> = {
      ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12],
    };
    if (!turn[e.key]) return;
    e.preventDefault();
    rotate(...turn[e.key]);
  };

  const current = selected ? BY_ID.get(selected)! : null;
  const status = (id: string) => (health[id]?.online ? 'online' : health[id]?.online === false ? 'offline' : 'unknown');

  return (
    <div className={`system-map system-map--graph ${className}`} onKeyDown={onKeyDown}>
      <div
        ref={stageRef}
        className="cg-stage"
        onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; fling.current = 0; }}
        onPointerMove={onPointerMove}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onPointerEnter={e => { mouseOver.current = e.pointerType === 'mouse'; }}
        onPointerLeave={() => { drag.current = null; mouseOver.current = false; }}
        tabIndex={0}
        role="group"
        aria-label="Infrastructure model. Drag or use arrow keys to rotate, Tab to reach each service."
      >
        <canvas ref={canvasRef} className="cg-canvas" aria-hidden="true" />

        {zones.map(zone => (
          <button
            key={zone.id}
            ref={el => { if (el) zoneEls.current.set(zone.id, el); else zoneEls.current.delete(zone.id); }}
            type="button"
            className="cg-zone"
            aria-pressed={zoneId === zone.id}
            onClick={() => { setSelected(null); setTour(null); setPulled(null); setZoneId(zoneId === zone.id ? null : zone.id); }}
          >
            {ZONE_NAMES[zone.id] ?? zone.label} <span>{zone.services.length}</span>
          </button>
        ))}

        {SERVICES.map(({ service }) => {
          const fate = pulled === service.id || impact?.down.has(service.id) ? 'down' : impact?.degraded.has(service.id) ? 'degraded' : null;
          return (
            <button
              key={service.id}
              ref={el => { if (el) nodeEls.current.set(service.id, el); else nodeEls.current.delete(service.id); }}
              type="button"
              className={`cg-node ${fate ? `cg-node--${fate}` : ''} ${DEGREE.get(service.id)! >= 5 ? 'cg-node--hub' : ''}`}
              data-status={impact ? undefined : status(service.id)}
              data-id={service.id}
              aria-pressed={selected === service.id}
              aria-label={`${service.name}, ${service.type}, ${fate ? `simulated ${fate}` : `${status(service.id)} at last snapshot`}`}
              onClick={() => pick(service.id)}
              onPointerEnter={() => setHovered(service.id)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(service.id)}
              onBlur={() => setHovered(null)}
            >
              <span className="cg-orb">
                <Icon name={SERVICE_TYPE_ICONS[service.type] ?? 'server'} size={14} weight="regular" aria-hidden="true" />
              </span>
              <span className="cg-label">{service.name}</span>
            </button>
          );
        })}

        <label className="cg-search">
          <Icon name="search" size={14} weight="regular" aria-hidden="true" />
          <input
            type="search"
            placeholder="Find a service"
            aria-label="Find a service"
            value={query}
            onChange={e => { setSelected(null); setPulled(null); setTour(null); setZoneId(null); setQuery(e.target.value); }}
          />
        </label>

        <div className="cg-tools" role="group" aria-label="Camera">
          <button type="button" onClick={() => { userZoom.current = clamp(userZoom.current * 1.25, 0.6, 2.4); }} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => { userZoom.current = clamp(userZoom.current / 1.25, 0.6, 2.4); }} aria-label="Zoom out">−</button>
          {!reduced && (
            <button type="button" className="cg-tools-wide" onClick={() => setSpinning(s => !s)} aria-pressed={spinning}>
              {spinning ? 'Pause' : 'Play'}
            </button>
          )}
          <button type="button" className="cg-tools-wide" onClick={reset}>Reset</button>
        </div>

        {!current && !tour && <p className="cg-hint">Drag to turn it. Pick a service, then pull its plug.</p>}

        {current && (
          <section className="cg-card" aria-label={`${current.service.name} summary`} onPointerDown={e => e.stopPropagation()}>
            <header>
              <h2>{current.service.name}</h2>
              <button type="button" onClick={() => { setSelected(null); setPulled(null); }} aria-label="Close summary">×</button>
            </header>
            <p>{current.service.desc}</p>
            {impact && (
              <div className="cg-impact" role="status">
                <strong>
                  {impact.down.size + impact.degraded.size === 0
                    ? 'Nothing else on this map depends on it.'
                    : [
                        impact.down.size && `${impact.down.size} more stop working`,
                        impact.degraded.size && `${impact.degraded.size} lose a feature`,
                      ].filter(Boolean).join(', ') + '.'}
                </strong>
                {impact.down.size > 0 && <span className="cg-impact-down">Down: {list(impact.down)}</span>}
                {impact.degraded.size > 0 && <span className="cg-impact-warn">Degraded: {list(impact.degraded)}</span>}
                <small>A simulation from the connections drawn here, not a live test.</small>
              </div>
            )}
            <div className="cg-actions">
              <button type="button" className="cg-plug" onClick={() => setPulled(pulled ? null : current.service.id)}>
                {pulled ? 'Plug it back in' : 'Pull the plug'}
              </button>
              <button type="button" onClick={() => onServiceClick?.(current.service, health[current.service.id])}>
                Full details
              </button>
            </div>
          </section>
        )}

        {path && tour && (
          <section className="cg-card" aria-label="Request walkthrough" onPointerDown={e => e.stopPropagation()}>
            <header>
              <h2>{path.label}</h2>
              <button type="button" onClick={() => setTour(null)} aria-label="Stop walkthrough">×</button>
            </header>
            <ol className="cg-hops">
              {path.steps.map((id, i) => (
                <li key={id} aria-current={i === tour.hop + 1 ? 'step' : undefined} data-done={i <= tour.hop}>{nameOf(id)}</li>
              ))}
            </ol>
            {reduced && path.steps.length > 2 && (
              <div className="cg-actions"><button type="button" onClick={stepTour}>Next hop</button></div>
            )}
          </section>
        )}
      </div>

      <div className="cg-bar">
        <span id="cg-bar-title">Follow a request</span>
        <div role="group" aria-labelledby="cg-bar-title">
          {requestPaths.map(p => (
            <button key={p.id} type="button" aria-pressed={tour?.id === p.id} onClick={() => startTour(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
