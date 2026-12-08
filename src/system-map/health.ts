/**
 * Health payload handling.
 *
 * The worker's /api/health answers `{ ok, timestamp }` — it is a liveness
 * ping, not a per-service map. Treating that response as the service health
 * map wiped every service's status and left the whole map reading "unknown".
 * Only entries that name a known service are accepted; anything else keeps
 * the static fallback.
 */

import type { HealthStatus } from '../types';
import { SERVICES } from '../data/infrastructure';

const SERVICE_IDS = new Set(SERVICES.map(s => s.id));

export function normalizeHealth(
  payload: unknown,
  fallback: Record<string, HealthStatus>
): Record<string, HealthStatus> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return fallback;

  const entries = Object.entries(payload as Record<string, unknown>).filter(
    ([id, value]) =>
      SERVICE_IDS.has(id) &&
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
  );

  if (entries.length === 0) return fallback;

  const next: Record<string, HealthStatus> = { ...fallback };
  for (const [id, value] of entries) {
    next[id] = value as HealthStatus;
  }
  return next;
}