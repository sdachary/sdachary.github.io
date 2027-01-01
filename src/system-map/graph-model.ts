/** Pure geometry and dependency logic for the Graph view. */
import type { Connection } from '../types';

export interface Vec {
  x: number;
  y: number;
  z: number;
}

export interface Camera {
  yaw: number;
  pitch: number;
  zoom: number;
  /** The world point held at the centre of the view. */
  target: Vec;
}

export interface Projected {
  x: number;
  y: number;
  /** Perspective scale: above 1 is nearer than the centre. */
  scale: number;
}

/** A long lens: near and far discs stay almost the same size. */
const FOCAL = 14;

export function project(p: Vec, cam: Camera, cx: number, cy: number, unit: number): Projected {
  const x = p.x - cam.target.x;
  const y = p.y - cam.target.y;
  const z = p.z - cam.target.z;
  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);
  const rx = x * cosY - z * sinY;
  const rz = x * sinY + z * cosY;
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  // Positive pitch looks down on the ring: the far side rises.
  const ry = y * cosP - rz * sinP;
  const depth = y * sinP + rz * cosP;
  const scale = FOCAL / Math.max(FOCAL + depth, 0.6);
  return { x: cx + rx * scale * unit * cam.zoom, y: cy + ry * scale * unit * cam.zoom, scale };
}

interface ZoneLike {
  id: string;
  services: Array<{ id: string }>;
}

/** Grid spacing between neighbouring blocks on a platform. */
const CELL = { x: 0.52, z: 0.74 };

/**
 * Where each tier's platform sits and how many blocks wide it is, composed by
 * hand so none touch. +x is right and +z is away from the viewer.
 */
type Plan = Record<string, { x: number; z: number; cols: number }>;
const WIDE_PLAN: Plan = {
  ai: { x: -1.5, z: 1.04, cols: 4 },
  edge: { x: 1.05, z: 1.04, cols: 4 },
  home: { x: -2.1, z: -0.96, cols: 2 },
  dns: { x: -0.99, z: -0.96, cols: 1 },
  data: { x: 0.2, z: -0.96, cols: 2 },
  external: { x: 1.86, z: -0.96, cols: 3 },
};
/** The same platforms stacked to run down a phone screen. */
const TALL_PLAN: Plan = {
  external: { x: -0.66, z: 2.45, cols: 2 },
  data: { x: 0.77, z: 2.45, cols: 2 },
  edge: { x: -0.94, z: 0.14, cols: 3 },
  ai: { x: 0.94, z: 0.14, cols: 3 },
  home: { x: -0.5, z: -1.85, cols: 2 },
  dns: { x: 0.68, z: -1.85, cols: 1 },
};

export interface Platform {
  x: number;
  z: number;
  /** Width along x and depth along z. */
  w: number;
  d: number;
}

export interface Layout {
  services: Map<string, Vec>;
  zones: Map<string, Platform>;
}

/** Every service is a block on its tier's platform, filled row by row from the back. */
export function layoutBoard(zones: ZoneLike[], tall = false): Layout {
  const services = new Map<string, Vec>();
  const platforms = new Map<string, Platform>();

  zones.forEach(zone => {
    const n = zone.services.length;
    const plan = (tall ? TALL_PLAN : WIDE_PLAN)[zone.id] ?? { x: 0, z: 0, cols: 2 };
    const cols = Math.min(plan.cols, n);
    const rows = Math.ceil(n / cols);
    platforms.set(zone.id, { x: plan.x, z: plan.z, w: cols * CELL.x + 0.14, d: rows * CELL.z + 0.1 });

    zone.services.forEach((service, k) => {
      const row = Math.floor(k / cols);
      const inRow = Math.min(cols, n - row * cols);
      services.set(service.id, {
        x: plan.x + ((k % cols) - (inRow - 1) / 2) * CELL.x,
        y: 0,
        z: plan.z + ((rows - 1) / 2 - row) * CELL.z,
      });
    });
  });

  return { services, zones: platforms };
}

/**
 * A circuit-board route between two blocks: out to an aisle, along it, and in.
 * `lane` shifts the aisle so parallel traces stay apart.
 */
export function route(a: Vec, b: Vec, lane: number): Vec[] {
  const offset = ((lane % 5) - 2) * 0.035;
  const mid = (Math.abs(a.z - b.z) < 0.1 ? a.z - 0.36 : Math.abs(a.z - b.z) < 0.8 ? (a.z + b.z) / 2 : 0) + offset;
  return [a, { x: a.x, y: a.y, z: mid }, { x: b.x, y: b.y, z: mid }, b];
}

/** The point a fraction `u` of the way along a route. */
export function along(points: Vec[], u: number): Vec {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y, p.z - points[i].z));
  let left = Math.min(Math.max(u, 0), 1) * lengths.reduce((sum, l) => sum + l, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] && lengths[i] > 0) {
      const t = left / lengths[i];
      const p = points[i];
      const q = points[i + 1];
      return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t };
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}

export interface Impact {
  /** Stop working. */
  down: Set<string>;
  /** Keep running but lose something. */
  degraded: Set<string>;
}

/**
 * What else is affected when `id` fails. A connection reads "from relies on
 * to", and `onFailure` says how hard.
 */
export function blastRadius(id: string, connections: Connection[]): Impact {
  const down = new Set<string>([id]);
  const queue = [id];
  while (queue.length) {
    const failed = queue.shift()!;
    for (const c of connections) {
      if (c.to !== failed || c.onFailure !== 'down' || down.has(c.from)) continue;
      down.add(c.from);
      queue.push(c.from);
    }
  }
  const degraded = new Set<string>();
  for (const c of connections) {
    if (c.onFailure === 'degraded' && down.has(c.to) && !down.has(c.from)) degraded.add(c.from);
  }
  down.delete(id);
  return { down, degraded };
}
