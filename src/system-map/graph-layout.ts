/**
 * Constellation layout for the Graph view.
 *
 * Services are placed in clusters around a zone anchor instead of in rigid
 * rows, so the graph reads as a network (the way an Obsidian graph does)
 * rather than as a table of cards. The layout is computed for the size of
 * the canvas it has to fill, so it lands at zoom 1 and stays legible.
 *
 * A canvas too narrow to hold the clusters falls back to rows of orbs: a
 * constellation that overlaps itself is worse than a tidy list.
 */

interface ZoneLike {
  id: string;
  services: Array<{ id: string }>;
}

export interface Point {
  x: number;
  y: number;
}

export interface ZoneCluster {
  id: string;
  anchor: Point;
  radius: number;
}

export interface GraphLayout {
  /** Orb centre per service id. */
  points: Map<string, Point>;
  clusters: ZoneCluster[];
  labels: Map<string, Point>;
  width: number;
  height: number;
  /** 'constellation' = clusters in the canvas, 'rows' = the narrow fallback. */
  mode: 'constellation' | 'rows';
}

const ORB = 52;
const LABEL_H = 30;
/** Width a service label needs; the clusters are spaced by this. */
const LABEL_W = 116;

/** Cluster anchors as fractions of the canvas. */
const ANCHORS: Record<string, [number, number]> = {
  edge: [0.12, 0.36],
  data: [0.34, 0.22],
  external: [0.88, 0.22],
  ai: [0.55, 0.74],
  dns: [0.10, 0.80],
  home: [0.78, 0.80],
};

/** The floating navbar and the graph toolbar sit over the top of the canvas. */
const TOP_INSET = 86;

export function computeGraphLayout(zones: ZoneLike[], width: number, height: number): GraphLayout {
  const W = Math.max(320, Math.round(width || 0));
  const H = Math.max(320, Math.round(height || 0));

  const points = new Map<string, Point>();
  const clusters: ZoneCluster[] = [];
  const labels = new Map<string, Point>();

  // Radius that keeps `n` orbs and their labels from touching:
  // circumference >= n * (label width + gap).
  const radiusFor = (n: number) => Math.max(64, Math.min(180, (n * (LABEL_W + 26)) / (Math.PI * 2)));

  const constellation = W >= 1100 && W / H >= 1.15;

  if (constellation) {
    zones.forEach(zone => {
      const n = Math.max(zone.services.length, 1);
      const radius = radiusFor(n);
      const [fx, fy] = ANCHORS[zone.id] ?? [0.5, 0.5];
      const anchor = {
        x: Math.min(Math.max(fx * W, radius + 24), W - radius - 24),
        y: Math.min(Math.max(fy * H, radius + TOP_INSET + 34), H - radius - 34),
      };
      clusters.push({ id: zone.id, anchor, radius });
      labels.set(zone.id, { x: anchor.x, y: anchor.y - radius - 34 });

      zone.services.forEach((service, i) => {
        const angle = -Math.PI / 2 + (i * Math.PI * 2) / n;
        // A small deterministic wobble keeps the ring from looking stamped.
        const wobble = 0.9 + 0.1 * (((i * 3) % 4) / 3);
        points.set(service.id, {
          x: anchor.x + Math.cos(angle) * radius * wobble,
          y: anchor.y + Math.sin(angle) * radius * wobble,
        });
      });
    });

    return { points, clusters, labels, width: W, height: H, mode: 'constellation' };
  }

  // Narrow canvas: rows of orbs per zone, the way the Flow view reads.
  const cols = Math.max(1, Math.floor((W - 32) / LABEL_W));
  const rowH = ORB + LABEL_H + 14;
  let y = 24;

  zones.forEach(zone => {
    const n = Math.max(zone.services.length, 1);
    const radius = radiusFor(n);
    const rows = Math.ceil(n / cols);
    const blockH = rows * rowH;
    const anchor = { x: W / 2, y: y + 18 + radius * 0.2 };
    clusters.push({ id: zone.id, anchor, radius });
    labels.set(zone.id, { x: W / 2, y: y });

    zone.services.forEach((service, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const inRow = Math.min(cols, n - row * cols);
      const rowWidth = inRow * LABEL_W - (LABEL_W - ORB);
      const startX = (W - rowWidth) / 2;
      points.set(service.id, {
        x: startX + col * LABEL_W + ORB / 2,
        y: y + 34 + row * rowH + ORB / 2,
      });
    });

    y += blockH + 22;
  });

  return { points, clusters, labels, width: W, height: y, mode: 'rows' };
}