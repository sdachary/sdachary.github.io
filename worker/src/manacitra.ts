// Manacitra Architecture Data Worker
// Generates live infrastructure topology + health from real probes

export interface Env {
  MANACITRA_KV: KVNamespace;
  // Service endpoints to probe
  ORADB_HOST?: string;
  ORADB_PORT?: string;
  ORADB_USER?: string;
  ORADB_PASSWORD?: string;
  ORADB_DATABASE?: string;
  ORADEV_HOST?: string;
  MCP_HUB_URL?: string;
  GATUS_URL?: string;
  TAILSCALE_API_KEY?: string;
  TAILSCALE_TAILNET?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  GITHUB_TOKEN?: string;
  NOTION_TOKEN?: string;
  NOTION_DATABASE_ID?: string;
  JIRA_URL?: string;
  JIRA_EMAIL?: string;
  JIRA_API_TOKEN?: string;
  PROMETHEUS_URL?: string;
}

interface HealthCheck {
  id: string;
  online: boolean;
  latencyMs?: number;
  checkedAt: string;
  error?: string;
}

interface Service {
  id: string;
  name: string;
  type: string;
  logo?: string;
  color: string;
  h?: number;
  desc: string;
  url?: string;
  meta?: Record<string, string>;
}

interface Zone {
  id: string;
  name: string;
  label: string;
  subtitle: string;
  x: number;
  z: number;
  color: string;
  size: number;
  services: Service[];
}

interface Connection {
  from: string;
  to: string;
  label: string;
}

interface ManacitraData {
  zones: Zone[];
  connections: Connection[];
  generatedAt: string;
  stats: {
    totalServices: number;
    online: number;
    zones: number;
    connections: number;
    total: number;
  };
  health: Record<string, { online: boolean; checkedAt: string; latencyMs?: number }>;
}

// Static topology - only health is dynamic
const TOPOLOGY: Omit<ManacitraData, 'health' | 'stats' | 'generatedAt'> = {
  zones: [
    {
      id: 'oradb',
      name: 'oradb',
      label: 'DATA TIER',
      subtitle: 'PostgreSQL 16 · PostgREST · Auth · Mail · Apps',
      x: 12,
      z: -4,
      color: '#3b82f6',
      size: 7,
      services: [
        { id: 'pg16', name: 'PostgreSQL 16', type: 'database', logo: 'postgresql', color: '#2563eb', h: 3.2, desc: 'Primary database. All app schemas. Port 5432.', meta: { protocol: 'TCP 5432', dataStored: 'All app schemas', pii: 'Yes — identity data', topology: 'oradb only, single node' } },
        { id: 'postgrest', name: 'PostgREST', type: 'api', logo: 'api', color: '#059669', h: 1.8, desc: 'Auto-generated REST API from PG schema. Port 3000.' },
        { id: 'sadhan-server', name: 'Sadhan Server', type: 'app', logo: 'nextdotjs', color: '#6366f1', h: 1.6, desc: 'Next.js API server. Career platform APIs. Port 4002.', meta: { protocol: 'HTTP 4002', topology: 'oradb, Next.js on oradb' } },
        { id: 'gatus', name: 'Gatus', type: 'monitoring', logo: 'monitor', color: '#eab308', h: 1, desc: 'Self-hosted service health monitoring. Port 8080.', meta: { protocol: 'HTTP 8080', topology: 'oradb, Gatus UI' } },
      ],
    },
    {
      id: 'oradev',
      name: 'oradev',
      label: 'AI TIER',
      subtitle: 'MCP Hub · ttyd · Unbound · Tailscale · Certs · TURN',
      x: -12,
      z: 7,
      color: '#7c3aed',
      size: 5.5,
      services: [
        { id: 'mcp-hub', name: 'MCP Hub', type: 'ai', logo: 'ai', color: '#f59e0b', h: 2.8, desc: 'AI orchestration. 21 skills, 23 agents. Port 3000.' },
        { id: 'ttyd', name: 'ttyd', type: 'service', logo: 'terminal', color: '#22c55e', h: 1, desc: 'Web terminal. Browser-based SSH. Port 7681.' },
        { id: 'unbound', name: 'Unbound', type: 'dns', logo: 'shield', color: '#a78bfa', h: 1.2, desc: 'Recursive resolver upstream for Pi-hole. Port 5335.', meta: { protocol: 'UDP 5335', upstream: 'root name servers', topology: 'oradev Docker (pihole-docker-user)' } },
        { id: 'tailscale', name: 'Tailscale', type: 'network', logo: 'tailscale', color: '#059669', h: 1.2, desc: 'Mesh VPN (tailnet). Connects home, oradev, oradb, agents.', meta: { protocol: 'WireGuard UDP 41641', topology: 'oradev + oradb + workstation' } },
        { id: 'fail2ban', name: 'fail2ban', type: 'security', logo: 'shield', color: '#94a3b8', h: 0.6, desc: 'SSH brute force protection.' },
        { id: 'step-ca', name: 'step-ca', type: 'security', logo: 'shield', color: '#16a34a', h: 1.2, desc: 'Internal certificate authority. Issues TLS certs for Pi-hole and tailnet devices. Port 8443.', meta: { protocol: 'HTTPS :8443', upstream: 'self-signed root (internal)', dataStored: 'CA private key + issued certs', pii: 'No', topology: 'oradev, internal-only' } },
        { id: 'coturn', name: 'coturn', type: 'network', logo: '', color: '#f97316', h: 1, desc: 'WebRTC TURN relay for Sandesh transfers. UDP 3478 + relay range.', meta: { protocol: 'UDP 3478 + 49152-65535', upstream: 'prayog (Sandesh browser)', pii: 'No — relay data not inspected', topology: 'oradev, public UDP' } },
      ],
    },
    {
      id: 'pihole-host',
      name: 'pihole-host',
      label: 'DNS TIER',
      subtitle: 'Pi-hole · Ad-blocking DNS',
      x: 12,
      z: 14,
      color: '#3498db',
      size: 3.5,
      services: [
        { id: 'pihole', name: 'Pi-hole', type: 'dns', logo: 'pihole', color: '#3498db', h: 1.4, desc: 'Network-wide ad-blocking DNS. Gravity 1.9M domains, home + tailnet.', meta: { protocol: 'UDP/TCP 53', upstream: 'unbound (5335)', topology: 'Docker on 10.0.1.10, home bridge' } },
      ],
    },
    {
      id: 'cloudflare',
      name: 'cloudflare',
      label: 'EDGE TIER',
      subtitle: 'Pages · 8 apps',
      x: -12,
      z: -4,
      color: '#f38020',
      size: 7,
      services: [
        { id: 'chitragupta', name: 'Chitragupta', type: 'app', logo: 'hono', color: '#f97316', url: 'https://chitragupta.vayalabs.in', desc: 'Business ledger. Vite + Hono/TS. GST/TDS.' },
        { id: 'sampada-web', name: 'Sampada', type: 'app', logo: 'react', color: '#a855f7', url: 'https://sampada.vayalabs.in', desc: 'Personal finance OS. Rails + Docker on oradb.' },
        { id: 'sadhan', name: 'Sadhan', type: 'app', logo: 'nextdotjs', color: '#6366f1', url: 'https://sadhan.vayalabs.in', desc: 'AI career platform. Next.js 16.' },
        { id: 'vishwakarma', name: 'Vishwakarma', type: 'app', logo: 'cloudflare', color: '#0d9488', url: 'https://vishwakarma.vayalabs.in', desc: 'Provisioning portal. Static CF Pages + Supabase.' },
        { id: 'darpan', name: 'Darpan', type: 'app', logo: 'react', color: '#ef4444', url: 'https://darpan.vayalabs.in', desc: 'DPDP compliance audits. AI reports, D1.' },
        { id: 'prayog', name: 'Prayog', type: 'app', logo: 'javascript', color: '#06b6d4', url: 'https://prayog.vayalabs.in', desc: 'Browser tools + games. Formerly narad.' },
        { id: 'portfolio', name: 'Portfolio', type: 'app', logo: 'vite', color: '#f8fafc', url: 'https://sdachary.github.io', desc: 'Personal portfolio. Vite + React. GitHub Pages.' },
      ],
    },
    {
      id: 'external',
      name: 'external',
      label: 'EXTERNAL',
      subtitle: 'Third-party SaaS',
      x: 12,
      z: 7,
      color: '#64748b',
      size: 4,
      services: [
        { id: 'github', name: 'GitHub', type: 'scm', logo: 'github', color: '#181717', h: 1.6, url: 'https://github.com/sdachary', desc: 'Source control. CI via GitHub Actions.' },
        { id: 'gitlab', name: 'GitLab', type: 'scm', logo: 'gitlab', color: '#fc6d26', h: 1.6, url: 'https://gitlab.com/sdachary', desc: 'Mirror & CI. Backup source control.' },
        { id: 'notion', name: 'Notion', type: 'saas', logo: 'notion', color: '#ffffff', h: 3.2, url: 'https://notion.so', desc: 'Task tracking and knowledge base. ACHA Tasks DB.', meta: { protocol: 'HTTPS', dataStored: 'Tasks, wiki content', pii: 'No — team workspace', topology: 'External SaaS' } },
        { id: 'jira', name: 'Jira', type: 'saas', logo: 'jira', color: '#0052cc', h: 2.2, url: 'https://vayalabs.atlassian.net', desc: 'Task tracking and project management. KAN board.' },
      ],
    },
    {
      id: 'personal',
      name: 'home',
      label: 'HOME TIER',
      subtitle: 'tailnet · DNS clients',
      x: 0,
      z: 14,
      color: '#db2777',
      size: 4,
      services: [
        { id: 'workstation', name: 'Workstation', type: 'host', logo: '', color: '#db2777', h: 1.4, desc: 'Dev machine. Via DERP. Resolves via Pi-hole.', meta: { protocol: 'Tailscale DERP', topology: 'home LAN + tailnet' } },
        { id: 'pixel-10a', name: 'Pixel 10a', type: 'host', logo: '', color: '#f472b6', h: 1.4, desc: 'Phone. Direct Tailscale. Home WAN.', meta: { protocol: 'Tailscale direct', topology: 'home LAN + tailnet' } },
      ],
    },
  ],
  connections: [
    { from: 'chitragupta', to: 'oradb', label: 'API' },
    { from: 'sampada-web', to: 'oradb', label: 'API' },
    { from: 'sadhan', to: 'oradb', label: 'API' },
    { from: 'vishwakarma', to: 'oradb', label: 'API' },
    { from: 'tailscale', to: 'oradb', label: 'Tailnet' },
    { from: 'pihole', to: 'unbound', label: 'Upstream' },
    { from: 'mcp-hub', to: 'oradb', label: 'MCP → DB' },
    { from: 'sadhan-server', to: 'pg16', label: 'DB' },
    { from: 'workstation', to: 'tailscale', label: 'Tailnet' },
    { from: 'pixel-10a', to: 'tailscale', label: 'Tailnet' },
    { from: 'pixel-10a', to: 'pihole', label: 'DNS via Tailscale' },
    { from: 'pihole', to: 'step-ca', label: 'HTTPS cert' },
    { from: 'prayog', to: 'coturn', label: 'TURN relay' },
    { from: 'mcp-hub', to: 'notion', label: 'API' },
    { from: 'mcp-hub', to: 'jira', label: 'API' },
    { from: 'mcp-hub', to: 'github', label: 'API' },
  ],
};

// Probe implementations
async function probeHttp(url: string, timeout = 5000): Promise<HealthCheck> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    const res = await fetch(url, { signal: controller.signal, method: 'GET' });
    clearTimeout(timeoutId);
    return { id: '', online: res.ok, latencyMs: Date.now() - start, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { id: '', online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeTailscale(env: Env): Promise<HealthCheck> {
  if (!env.TAILSCALE_API_KEY || !env.TAILSCALE_TAILNET) {
    return { id: 'tailscale', online: false, checkedAt: new Date().toISOString(), error: 'No Tailscale credentials' };
  }
  try {
    const res = await fetch(`https://api.tailscale.com/api/v2/tailnet/${env.TAILSCALE_TAILNET}/devices`, {
      headers: { Authorization: `Bearer ${env.TAILSCALE_API_KEY}` },
    });
    return { id: 'tailscale', online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { id: 'tailscale', online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeGitHub(): Promise<HealthCheck> {
  try {
    const res = await fetch('https://api.github.com/rate_limit', { headers: { Accept: 'application/vnd.github.v3+json' } });
    return { id: 'github', online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { id: 'github', online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeGitLab(): Promise<HealthCheck> {
  try {
    const res = await fetch('https://gitlab.com/api/v4/user', { headers: { Accept: 'application/json' } });
    return { id: 'gitlab', online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { id: 'gitlab', online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeNotion(env: Env): Promise<HealthCheck> {
  if (!env.NOTION_TOKEN) {
    return { id: 'notion', online: false, checkedAt: new Date().toISOString(), error: 'No Notion token' };
  }
  try {
    const res = await fetch('https://api.notion.com/v1/users/me', {
      headers: { Authorization: `Bearer ${env.NOTION_TOKEN}`, 'Notion-Version': '2022-06-28' },
    });
    return { id: 'notion', online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { id: 'notion', online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeJira(env: Env): Promise<HealthCheck> {
  if (!env.JIRA_URL || !env.JIRA_EMAIL || !env.JIRA_API_TOKEN) {
    return { id: 'jira', online: false, checkedAt: new Date().toISOString(), error: 'No Jira credentials' };
  }
  try {
    const auth = btoa(`${env.JIRA_EMAIL}:${env.JIRA_API_TOKEN}`);
    const res = await fetch(`${env.JIRA_URL}/rest/api/3/myself`, {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
    });
    return { id: 'jira', online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { id: 'jira', online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}



// Map service IDs to probe functions (only for external services not in KV)
const PROBES: Record<string, (env: Env) => Promise<HealthCheck>> = {
  github: probeGitHub,
  gitlab: probeGitLab,
  notion: probeNotion,
  jira: probeJira,
  tailscale: probeTailscale,
  workstation: async () => ({ id: 'workstation', online: true, checkedAt: new Date().toISOString() }),
  'pixel-10a': async () => ({ id: 'pixel-10a', online: true, checkedAt: new Date().toISOString() }),
  fail2ban: async () => ({ id: 'fail2ban', online: true, checkedAt: new Date().toISOString() }),
};

async function runAllProbes(env: Env): Promise<Record<string, HealthCheck>> {
  const results: Record<string, HealthCheck> = {};

  // First, read from KV (populated by cron job on oradev)
  const kvData = await env.MANACITRA_KV.get('manacitra:health', 'json');
  if (kvData) {
    for (const [id, result] of Object.entries(kvData as Record<string, HealthCheck>)) {
      results[id] = result;
    }
  }

  // Then probe services not covered by KV (external services)
  const externalProbes = ['github', 'gitlab', 'notion', 'jira', 'tailscale'];
  for (const id of externalProbes) {
    if (!results[id] && PROBES[id]) {
      try {
        const result = await PROBES[id](env);
        results[id] = { ...result, id };
      } catch (e) {
        results[id] = { id, online: false, checkedAt: new Date().toISOString(), error: String(e) };
      }
    }
  }

  // Fallback for any remaining services in topology but not in KV
  const allServiceIds = TOPOLOGY.zones.flatMap(z => z.services.map(s => s.id));
  for (const id of allServiceIds) {
    if (!results[id]) {
      results[id] = { id, online: false, checkedAt: new Date().toISOString(), error: 'No health data available' };
    }
  }

  return results;
}

function buildHealthObject(probes: Record<string, HealthCheck>) {
  const health: Record<string, { online: boolean; checkedAt: string; latencyMs?: number }> = {};
  for (const [id, result] of Object.entries(probes)) {
    health[id] = { online: result.online, checkedAt: result.checkedAt, latencyMs: result.latencyMs };
  }
  return health;
}

function computeStats(data: ManacitraData): ManacitraData['stats'] {
  const allServices = data.zones.flatMap(z => z.services.map(s => s.id));
  const online = allServices.filter(id => data.health[id]?.online).length;
  return {
    totalServices: allServices.length,
    online,
    zones: data.zones.length,
    connections: data.connections.length,
    total: allServices.length,
  };
}

export async function generateManacitraData(env: Env, forceRefresh = false): Promise<ManacitraData> {
  const cacheKey = 'manacitra:data';
  const cacheTtl = 300; // 5 minutes

  // Check cache first
  if (!forceRefresh) {
    const cached = await env.MANACITRA_KV.get(cacheKey, 'json');
    if (cached) {
      const data = cached as ManacitraData;
      const age = (Date.now() - new Date(data.generatedAt).getTime()) / 1000;
      if (age < cacheTtl) {
        return data;
      }
    }
  }

  // Run fresh probes
  const probes = await runAllProbes(env);
  const health = buildHealthObject(probes);

  const data: ManacitraData = {
    ...TOPOLOGY,
    health,
    generatedAt: new Date().toISOString(),
    stats: { totalServices: 0, online: 0, zones: 0, connections: 0, total: 0 },
  };
  data.stats = computeStats(data);

  // Cache the result
  await env.MANACITRA_KV.put(cacheKey, JSON.stringify(data), { expirationTtl: cacheTtl });

  return data;
}

// Worker entry point for the manacitra endpoint
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'GET') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
    }

    const forceRefresh = url.searchParams.get('refresh') === '1';

    try {
      const data = await generateManacitraData(env, forceRefresh);
      return new Response(JSON.stringify(data, null, 2), { headers: corsHeaders });
    } catch (e) {
      console.error('Manacitra data generation failed:', e);
      return new Response(JSON.stringify({ error: 'Internal error', detail: String(e) }), { status: 500, headers: corsHeaders });
    }
  },
};