/** ============================================================================
 *  INFRASTRUCTURE DATA — System Map v2: Graph + Flow
 *  Source of truth for the system map hero
 *  ============================================================================ */

import type { InfrastructureData, Tier, Service, Connection, RequestPath, HealthStatus } from '../types';

// --- Tier definitions (order matters for layout) ---
export const TIERS: Omit<Tier, 'services'>[] = [
  { id: 'edge', label: 'EDGE TIER', subtitle: 'Cloudflare Pages · 7 Apps', color: '#f38020', x: -12, z: -4 },
  { id: 'data', label: 'DATA TIER', subtitle: 'PostgreSQL 16 · PostgREST · Sadhan Server · Gatus', color: '#3b82f6', x: 12, z: -4 },
  { id: 'ai', label: 'AI TIER', subtitle: 'MCP Hub · ttyd · Unbound · Tailscale · Certs · TURN', color: '#7c3aed', x: -12, z: 7 },
  { id: 'dns', label: 'DNS TIER', subtitle: 'Pi-hole · Ad-blocking DNS', color: '#3498db', x: 12, z: 14 },
  { id: 'external', label: 'EXTERNAL', subtitle: 'Third-party SaaS', color: '#64748b', x: 12, z: 7 },
  { id: 'home', label: 'HOME TIER', subtitle: 'Tailnet · DNS Clients', color: '#db2777', x: 0, z: 14 },
];

// --- Services ---
export const SERVICES: Service[] = [
  // EDGE TIER
  { id: 'chitragupta', name: 'Chitragupta', type: 'app', logo: 'hono', color: '#f97316', desc: 'Business ledger. Vite + Hono/TS. GST/TDS.', url: 'https://chitragupta.vayalabs.in', criticality: 'high' },
  { id: 'sampada-web', name: 'Sampada', type: 'app', logo: 'react', color: '#a855f7', desc: 'Personal finance OS. Rails + Docker on oradb.', url: 'https://sampada.vayalabs.in', criticality: 'high' },
  { id: 'sadhan', name: 'Sadhan', type: 'app', logo: 'nextdotjs', color: '#6366f1', desc: 'AI career platform. Next.js 16.', url: 'https://sadhan.vayalabs.in', criticality: 'critical' },
  { id: 'vishwakarma', name: 'Vishwakarma', type: 'app', logo: 'cloudflare', color: '#0d9488', desc: 'Provisioning portal. Static CF Pages + Supabase.', url: 'https://vishwakarma.vayalabs.in', criticality: 'medium' },
  { id: 'darpan', name: 'Darpan', type: 'app', logo: 'react', color: '#ef4444', desc: 'DPDP compliance audits. AI reports, D1.', url: 'https://darpan.vayalabs.in', criticality: 'high' },
  { id: 'prayog', name: 'Prayog', type: 'app', logo: 'javascript', color: '#06b6d4', desc: 'Browser tools + games. Formerly narad.', url: 'https://prayog.vayalabs.in', criticality: 'medium' },
  { id: 'portfolio', name: 'Portfolio', type: 'app', logo: 'vite', color: '#f8fafc', desc: 'Personal portfolio. Vite + React. GitHub Pages.', url: 'https://sdachary.github.io', criticality: 'medium' },

  // DATA TIER
  { id: 'pg16', name: 'PostgreSQL 16', type: 'database', logo: 'postgresql', color: '#2563eb', desc: 'Primary database. All app schemas. Port 5432.', criticality: 'critical', meta: { protocol: 'TCP 5432', dataStored: 'All app schemas', pii: 'Yes — identity data', topology: 'oradb only, single node' } },
  { id: 'postgrest', name: 'PostgREST', type: 'api', logo: 'api', color: '#059669', desc: 'Auto-generated REST API from PG schema. Port 3000.', criticality: 'high' },
  { id: 'sadhan-server', name: 'Sadhan Server', type: 'app', logo: 'nextdotjs', color: '#6366f1', desc: 'Next.js API server. Career platform APIs. Port 4002.', criticality: 'critical', meta: { protocol: 'HTTP 4002', topology: 'oradb, Next.js on oradb' } },
  { id: 'gatus', name: 'Gatus', type: 'monitoring', logo: 'monitor', color: '#eab308', desc: 'Self-hosted service health monitoring. Port 8080.', criticality: 'high', meta: { protocol: 'HTTP 8080', topology: 'oradb, Gatus UI' } },

  // AI TIER
  { id: 'mcp-hub', name: 'MCP Hub', type: 'ai', logo: 'ai', color: '#f59e0b', desc: 'AI orchestration. 21 skills, 23 agents. Port 3000.', criticality: 'critical' },
  { id: 'ttyd', name: 'ttyd', type: 'service', logo: 'terminal', color: '#22c55e', desc: 'Web terminal. Browser-based SSH. Port 7681.', criticality: 'medium' },
  { id: 'unbound', name: 'Unbound', type: 'dns', logo: 'shield', color: '#a78bfa', desc: 'Recursive resolver upstream for Pi-hole. Port 5335.', criticality: 'high', meta: { protocol: 'UDP 5335', upstream: 'root name servers', topology: 'oradev Docker (pihole-docker-user)' } },
  { id: 'tailscale', name: 'Tailscale', type: 'network', logo: 'tailscale', color: '#059669', desc: 'Mesh VPN (tailnet). Connects home, oradev, oradb, agents.', criticality: 'critical', meta: { protocol: 'WireGuard UDP 41641', topology: 'oradev + oradb + workstation' } },
  { id: 'fail2ban', name: 'fail2ban', type: 'security', logo: 'shield', color: '#94a3b8', desc: 'SSH brute force protection.', criticality: 'medium' },
  { id: 'step-ca', name: 'step-ca', type: 'security', logo: 'shield', color: '#16a34a', desc: 'Internal certificate authority. Issues TLS certs. Port 8443.', criticality: 'high', meta: { protocol: 'HTTPS :8443', upstream: 'self-signed root (internal)', dataStored: 'CA private key + issued certs', pii: 'No', topology: 'oradev, internal-only' } },
  { id: 'coturn', name: 'coturn', type: 'network', logo: '', color: '#f97316', desc: 'WebRTC TURN relay for Sandesh transfers. UDP 3478 + relay range.', criticality: 'medium', meta: { protocol: 'UDP 3478 + 49152-65535', upstream: 'prayog (Sandesh browser)', pii: 'No — relay data not inspected', topology: 'oradev, public UDP' } },

  // DNS TIER
  { id: 'pihole', name: 'Pi-hole', type: 'dns', logo: 'pihole', color: '#3498db', desc: 'Network-wide ad-blocking DNS. Gravity 1.9M domains, home + tailnet.', criticality: 'high', meta: { protocol: 'UDP/TCP 53', upstream: 'unbound (5335)', topology: 'Docker on 10.0.1.10, home bridge' } },

  // EXTERNAL
  { id: 'github', name: 'GitHub', type: 'scm', logo: 'github', color: '#181717', desc: 'Source control. CI via GitHub Actions.', url: 'https://github.com/sdachary', criticality: 'high' },
  { id: 'notion', name: 'Notion', type: 'saas', logo: 'notion', color: '#ffffff', desc: 'Task tracking and knowledge base. ACHA Tasks DB.', url: 'https://notion.so', criticality: 'medium', meta: { protocol: 'HTTPS', dataStored: 'Tasks, wiki content', pii: 'No — team workspace', topology: 'External SaaS' } },
  { id: 'jira', name: 'Jira', type: 'saas', logo: 'jira', color: '#0052cc', desc: 'Task tracking and project management. KAN board.', url: 'https://vayalabs.atlassian.net', criticality: 'high' },

  // HOME TIER
  { id: 'workstation', name: 'Workstation', type: 'host', logo: '', color: '#db2777', desc: 'Dev machine. Via DERP. Resolves via Pi-hole.', criticality: 'medium', meta: { protocol: 'Tailscale DERP', topology: 'home LAN + tailnet' } },
  { id: 'pixel-10a', name: 'Pixel 10a', type: 'host', logo: '', color: '#f472b6', desc: 'Phone. Direct Tailscale. Home WAN.', criticality: 'low', meta: { protocol: 'Tailscale direct', topology: 'home LAN + tailnet' } },
];

// --- Connections (edges) ---
// `from` relies on `to`; `onFailure` drives the Graph view's "pull the plug".
export const CONNECTIONS: Connection[] = [
  // Apps → Database
  { from: 'chitragupta', to: 'pg16', label: 'API', type: 'sync', onFailure: 'down' },
  { from: 'sampada-web', to: 'pg16', label: 'API', type: 'sync', onFailure: 'down' },
  { from: 'sadhan', to: 'pg16', label: 'API', type: 'sync', onFailure: 'down' },
  { from: 'vishwakarma', to: 'pg16', label: 'API', type: 'sync', onFailure: 'down' },
  { from: 'tailscale', to: 'pg16', label: 'Tailnet', type: 'sync', onFailure: 'none' },

  // DNS chain
  { from: 'pihole', to: 'unbound', label: 'Upstream', type: 'dns', onFailure: 'down' },

  // Internal services
  { from: 'mcp-hub', to: 'pg16', label: 'MCP → DB', type: 'sync', onFailure: 'down' },
  { from: 'sadhan-server', to: 'pg16', label: 'DB', type: 'sync', onFailure: 'down' },

  // Home → Network
  { from: 'workstation', to: 'tailscale', label: 'Tailnet', type: 'sync', onFailure: 'degraded' },
  { from: 'pixel-10a', to: 'tailscale', label: 'Tailnet', type: 'sync', onFailure: 'degraded' },
  { from: 'pixel-10a', to: 'pihole', label: 'DNS via Tailscale', type: 'dns', onFailure: 'degraded' },

  // Certificates
  { from: 'pihole', to: 'step-ca', label: 'HTTPS cert', type: 'sync', onFailure: 'degraded' },

  // AI/Tools
  { from: 'prayog', to: 'coturn', label: 'TURN relay', type: 'stream', onFailure: 'degraded' },
  { from: 'mcp-hub', to: 'notion', label: 'API', type: 'async', onFailure: 'degraded' },
  { from: 'mcp-hub', to: 'jira', label: 'API', type: 'async', onFailure: 'degraded' },
  { from: 'mcp-hub', to: 'github', label: 'API', type: 'async', onFailure: 'degraded' },
];

// --- Request paths for Flow View ---
export const REQUEST_PATHS: RequestPath[] = [
  {
    id: 'web-request',
    label: 'Web Request Flow',
    steps: ['chitragupta', 'pg16'],
    color: '#C2410C',
    particleSpeed: 1.0,
  },
  {
    id: 'ai-query',
    label: 'AI Career Query',
    steps: ['sadhan', 'mcp-hub', 'pg16'],
    color: '#C2410C',
    particleSpeed: 1.2,
  },
  {
    id: 'finance-sync',
    label: 'Finance Data Sync',
    steps: ['sampada-web', 'pg16'],
    color: '#C2410C',
    particleSpeed: 0.8,
  },
  {
    id: 'dns-resolution',
    label: 'DNS Resolution',
    steps: ['pixel-10a', 'pihole', 'unbound'],
    color: '#C2410C',
    particleSpeed: 1.5,
  },
  {
    id: 'mcp-orchestration',
    label: 'MCP Orchestration',
    steps: ['mcp-hub', 'jira', 'notion', 'github'],
    color: '#C2410C',
    particleSpeed: 0.9,
  },
  {
    id: 'tailnet-access',
    label: 'Tailnet Access',
    steps: ['workstation', 'tailscale', 'pg16'],
    color: '#C2410C',
    particleSpeed: 1.1,
  },
];

// --- Static health (fallback; live data comes from worker) ---
export const STATIC_HEALTH: Record<string, HealthStatus> = {
  pg16: { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
  postgrest: { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
  'sadhan-server': { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
  gatus: { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
  'mcp-hub': { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  ttyd: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  unbound: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  tailscale: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  fail2ban: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  'step-ca': { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  coturn: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  pihole: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  chitragupta: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  'sampada-web': { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  sadhan: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  vishwakarma: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  darpan: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  prayog: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  portfolio: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  github: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  notion: { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
  jira: { online: true, checked_at: '2026-12-02T18:00:00.000Z' },
  workstation: { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
  'pixel-10a': { online: false, checked_at: '2026-12-02T18:00:00.000Z' },
};

// --- Assembled infrastructure data ---
export const INFRASTRUCTURE_DATA: InfrastructureData = {
  zones: TIERS.map(tier => ({
    ...tier,
    services: SERVICES.filter(s => {
      // Map service to tier by criticality/knowledge
      if (['chitragupta', 'sampada-web', 'sadhan', 'vishwakarma', 'darpan', 'prayog', 'portfolio'].includes(s.id)) return tier.id === 'edge';
      if (['pg16', 'postgrest', 'sadhan-server', 'gatus'].includes(s.id)) return tier.id === 'data';
      if (['mcp-hub', 'ttyd', 'unbound', 'tailscale', 'fail2ban', 'step-ca', 'coturn'].includes(s.id)) return tier.id === 'ai';
      if (['pihole'].includes(s.id)) return tier.id === 'dns';
      if (['github', 'notion', 'jira'].includes(s.id)) return tier.id === 'external';
      if (['workstation', 'pixel-10a'].includes(s.id)) return tier.id === 'home';
      return false;
    }),
  })),
  connections: CONNECTIONS,
  requestPaths: REQUEST_PATHS,
  generated_at: new Date().toISOString(),
  stats: {
    total_services: SERVICES.length,
    online: Object.values(STATIC_HEALTH).filter(h => h.online).length,
    zones: TIERS.length,
    connections: CONNECTIONS.length,
  },
  health: STATIC_HEALTH,
};

// --- Helper functions ---
export function getServiceById(id: string): Service | undefined {
  return SERVICES.find(s => s.id === id);
}

export function getTierById(id: string): Tier | undefined {
  return INFRASTRUCTURE_DATA.zones.find(z => z.id === id);
}

export function getConnectionsForService(serviceId: string): Connection[] {
  return CONNECTIONS.filter(c => c.from === serviceId || c.to === serviceId);
}

export function getRequestPathsForService(serviceId: string): RequestPath[] {
  return REQUEST_PATHS.filter(p => p.steps.includes(serviceId));
}

export function getHealth(serviceId: string): HealthStatus | undefined {
  return STATIC_HEALTH[serviceId];
}

export function getCriticalityColor(criticality: Service['criticality']): string {
  switch (criticality) {
    case 'critical': return '#ef4444';
    case 'high': return '#f59e0b';
    case 'medium': return '#e86c00';
    case 'low': return '#22c55e';
    default: return '#71717a';
  }
}