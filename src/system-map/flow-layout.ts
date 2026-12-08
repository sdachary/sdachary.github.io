/**
 * Shared layout math for the Flow view's virtual canvas.
 * Fixed virtual resolution — the canvas scales to fit its container.
 * Kept independent of the Architecture SVG so the Flow view renders
 * even when mounted without it.
 */

export const VW = 1600;
export const VH = 900;

export const PAD_X = 64;
export const PAD_Y = 40;
export const TIER_H = 118;
export const TIER_GAP = 26;
export const LABEL_H = 36;
export const PILL_W = 172;
export const PILL_H = 46;
export const PILL_GAP = 14;

export interface PillRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  tierIndex: number;
}

export interface TierBand {
  id: string;
  y: number;
  height: number;
  labelY: number;
}

export interface FlowLayout {
  pills: PillRect[];
  pillById: Map<string, PillRect>;
  tiers: TierBand[];
  width: number;
  height: number;
}

interface TierLike {
  id: string;
  services: Array<{ id: string }>;
}

export function computeFlowLayout(zones: TierLike[], box: { width: number; height: number }): FlowLayout {
  const width = box.width || VW;
  const height = box.height || VH;
  const pills: PillRect[] = [];
  const pillById = new Map<string, PillRect>();
  const tiers: TierBand[] = [];

  zones.forEach((zone, tierIndex) => {
    const bandY = PAD_Y + tierIndex * (TIER_H + TIER_GAP);
    tiers.push({ id: zone.id, y: bandY, height: TIER_H, labelY: bandY + LABEL_H / 2 });

    const n = zone.services.length;
    const totalWidth = n * PILL_W + (n - 1) * PILL_GAP;
    const startX = (width - totalWidth) / 2;
    const y = bandY + LABEL_H + (TIER_H - LABEL_H - PILL_H) / 2;

    zone.services.forEach((service, i) => {
      const x = startX + i * (PILL_W + PILL_GAP);
      const pill: PillRect = {
        id: service.id,
        x,
        y,
        w: PILL_W,
        h: PILL_H,
        cx: x + PILL_W / 2,
        cy: y + PILL_H / 2,
        tierIndex,
      };
      pills.push(pill);
      pillById.set(service.id, pill);
    });
  });

  return { pills, pillById, tiers, width, height };
}

/** Critically-damped bezier sample for a connection between two pills. */
export function sampleConnection(
  from: PillRect,
  to: PillRect,
  samples = 48
): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  const fromTier = from.tierIndex;
  const toTier = to.tierIndex;

  let p0 = { x: from.cx, y: from.cy };
  let p3 = { x: to.cx, y: to.cy };
  let c1: { x: number; y: number };
  let c2: { x: number; y: number };

  if (fromTier === toTier) {
    // Same tier — arc above
    const cy = Math.min(from.cy, to.cy) - 56;
    c1 = { x: from.cx, y: cy };
    c2 = { x: to.cx, y: cy };
    p0 = { x: from.cx, y: from.y };
    p3 = { x: to.cx, y: to.y };
  } else if (toTier > fromTier) {
    // Forward — cubic down
    const midY = (from.y + to.y) / 2;
    c1 = { x: from.cx, y: midY };
    c2 = { x: to.cx, y: midY };
    p0 = { x: from.cx, y: from.y + from.h };
    p3 = { x: to.cx, y: to.y };
  } else {
    // Backward — loop around the side
    const dir = from.cx <= to.cx ? -1 : 1;
    const offset = 90 + Math.abs(fromTier - toTier) * 36;
    const midX = from.cx + dir * offset;
    c1 = { x: midX, y: from.cy };
    c2 = { x: midX, y: to.cy };
    p0 = { x: from.cx + dir * (from.w / 2), y: from.cy };
    p3 = { x: to.cx + dir * (to.w / 2), y: to.cy };
  }

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const mt = 1 - t;
    const x = mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p3.x;
    const y = mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p3.y;
    points.push({ x, y });
  }
  return points;
}

export function polylineLengths(points: Array<{ x: number; y: number }>): number[] {
  const cumulative: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    cumulative.push(cumulative[i - 1] + Math.hypot(dx, dy));
  }
  return cumulative;
}

export function pointAtLength(
  points: Array<{ x: number; y: number }>,
  cumulative: number[],
  length: number
): { x: number; y: number } {
  if (length <= 0) return points[0];
  const total = cumulative[cumulative.length - 1];
  if (length >= total) return points[points.length - 1];

  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid] <= length) lo = mid;
    else hi = mid;
  }
  const segLen = cumulative[hi] - cumulative[lo] || 1;
  const t = (length - cumulative[lo]) / segLen;
  return {
    x: points[lo].x + (points[hi].x - points[lo].x) * t,
    y: points[lo].y + (points[hi].y - points[lo].y) * t,
  };
}
