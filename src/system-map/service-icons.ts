/**
 * Icon picks for the system map: one symbol per service type and per zone,
 * so a diagram can be read without decoding a word of it.
 */

import type { IconName } from '../components/IconMap';

/** Service type → Phosphor glyph. */
export const SERVICE_TYPE_ICONS: Record<string, IconName> = {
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

/** Zone id → Phosphor glyph. */
export const ZONE_ICONS: Record<string, IconName> = {
  edge: 'cloud',
  data: 'database',
  ai: 'sparkle',
  dns: 'globe',
  external: 'stack',
  home: 'harddrive',
};