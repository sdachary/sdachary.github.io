/**
 * Shared layout math for the Flow view's canvas.
 *
 * One layout unit is one CSS pixel: the canvas is drawn at 1:1 instead of
 * being scaled down from a fixed virtual resolution, so a service label keeps
 * its authored size on every screen. The layout is computed for the stage it
 * has to fill and wraps a zone's services into extra rows when the stage is
 * too narrow for one row.
 */

export const PAD_X = 24;
export const PAD_Y = 16;
export const TIER_LABEL_H = 26;
export const TIER_PAD = 8;
export const TIER_GAP = 12;
export const PILL_W_MAX = 172;
export const PILL_W_MIN = 136;
export const PILL_H = 44;
export const PILL_GAP = 12;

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
  rows: number;
}

export interface FlowLayout {
  pills: PillRect[];
  pillById: Map<string, PillRect>;
  tiers: TierBand[];
  width: number;
  height: number;
  /** Height the diagram needs before it stretches to fill a taller stage. */
  contentHeight: number;
}

interface TierLike {
  id: string;
  services: Array<{ id: string }>;
}

export function computeFlowLayout(zones: TierLike[], box: { width: number; height: number }): FlowLayout {
  const width = Math.max(280, Math.round(box.width || 0));
  const avail = Math.max(120, width - PAD_X * 2);

  // Per zone: how many pills fit side by side, and how wide they can be.
  const plans = zones.map(zone => {
    const n = Math.max(zone.services.length, 1);
    const maxCols = Math.max(1, Math.floor((avail + PILL_GAP) / (PILL_W_MIN + PILL_GAP)));
    const cols = Math.min(n, maxCols);
    const rows = Math.ceil(n / cols);
    const pillW = Math.min(PILL_W_MAX, Math.floor((avail - (cols - 1) * PILL_GAP) / cols));
    const bandH = TIER_LABEL_H + TIER_PAD * 2 + rows * PILL_H + (rows - 1) * PILL_GAP;
    return { zone, n, cols, rows, pillW, bandH };
  });

  const contentHeight =
    plans.reduce((sum, p) => sum + p.bandH, 0) +
    Math.max(0, plans.length - 1) * TIER_GAP +
    PAD_Y * 2 +
    40; // bottom padding so last tier's pills aren't flush with edge

  // Stretch into a taller stage instead of leaving a gap below the diagram.
  const extra = Math.max(0, (box.height - contentHeight) / Math.max(1, plans.length));

  const pills: PillRect[] = [];
  const pillById = new Map<string, PillRect>();
  const tiers: TierBand[] = [];
  let y = PAD_Y;

  plans.forEach((plan, tierIndex) => {
    const bandH = plan.bandH + extra;
    tiers.push({
      id: plan.zone.id,
      y,
      height: bandH,
      labelY: y + TIER_PAD + TIER_LABEL_H / 2,
      rows: plan.rows,
    });

    plan.zone.services.forEach((service, i) => {
      const row = Math.floor(i / plan.cols);
      const col = i % plan.cols;
      const inRow = Math.min(plan.cols, plan.n - row * plan.cols);
      const rowWidth = inRow * plan.pillW + (inRow - 1) * PILL_GAP;
      const rowX = PAD_X + (avail - rowWidth) / 2;
      const x = rowX + col * (plan.pillW + PILL_GAP);
      const py = y + TIER_LABEL_H + TIER_PAD + extra / 2 + row * (PILL_H + PILL_GAP);
      const pill: PillRect = {
        id: service.id,
        x,
        y: py,
        w: plan.pillW,
        h: PILL_H,
        cx: x + plan.pillW / 2,
        cy: py + PILL_H / 2,
        tierIndex,
      };
      pills.push(pill);
      pillById.set(service.id, pill);
    });

    y += bandH + TIER_GAP;
  });

  return {
    pills,
    pillById,
    tiers,
    width,
    height: Math.max(contentHeight, Math.round(box.height || 0)),
    contentHeight,
  };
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
    cumulative[i] = cumulative[i - 1] + Math.hypot(dx, dy);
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