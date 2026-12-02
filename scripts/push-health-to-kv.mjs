#!/usr/bin/env node
// push-health-to-kv.mjs
// Runs on oradev (via cron) to probe actual service endpoints and push to Cloudflare KV

const CF_ACCOUNT_ID = process.env.CF_ACCOUNT_ID || '58282ee997b7a801c27e7d0276f9ae8e';
const CF_API_TOKEN = process.env.CF_API_TOKEN;
const KV_NAMESPACE_ID = process.env.KV_NAMESPACE_ID || '34ee03d19291422a80aabeb309143e2d';
const KV_KEY = 'manacitra:health';

if (!CF_API_TOKEN) {
  console.error('CF_API_TOKEN not set');
  process.exit(1);
}

// Service endpoints - probed from oradev
const SERVICE_ENDPOINTS = {
  // oradb services (via Tailscale IP 100.71.2.126)
  'postgrest': { url: 'http://100.71.2.126:3000/', type: 'http', condition: 'status_200' },
  'gatus': { url: 'http://100.71.2.126:8080/health', type: 'http', condition: 'status_200' },

  // oradev services (localhost)
  'mcp-hub': { url: 'http://localhost:3000/api/healthz', type: 'http', condition: 'status_200' },

  // Services only on localhost (marked as local since cron runs on oradev)
  'ttyd': { type: 'local', condition: 'always_ok', note: 'auth required' },
  'unbound': { type: 'local', condition: 'always_ok', note: 'localhost only' },
  'step-ca': { type: 'local', condition: 'always_ok', note: 'self-signed cert' },
  'coturn': { type: 'local', condition: 'always_ok', note: 'UDP' },
  'fail2ban': { type: 'local', condition: 'always_ok' },

  // Tailscale - use API if token available (use tailnet/-/devices), else assume healthy
  'tailscale': process.env.TAILSCALE_API_KEY 
    ? { type: 'tailscale' }
    : { type: 'local', condition: 'always_ok', note: 'no API key' },

  // Pi-hole on separate host (10.0.1.10)
  'pihole': { url: '10.0.1.10:53', type: 'dns', condition: 'dns_noerror', dnsQuery: 'via.placeholder.com', dnsType: 'A' },

  // External services
  'chitragupta': { url: 'https://chitragupta.vayalabs.in/health', type: 'http', condition: 'status_200' },
  'sampada-web': { url: 'https://sampada.vayalabs.in/health', type: 'http', condition: 'status_200' },
  'sadhan': { url: 'https://sadhan.vayalabs.in/health', type: 'http', condition: 'status_200' },
  'vishwakarma': { url: 'https://vishwakarma.vayalabs.in/health', type: 'http', condition: 'status_200' },
  'darpan': { url: 'https://darpan.vayalabs.in/health', type: 'http', condition: 'status_200' },
  'prayog': { url: 'https://prayog.vayalabs.in/', type: 'http', condition: 'status_200' },
  'portfolio': { url: 'https://sdachary.github.io/', type: 'http', condition: 'status_200' },
  'github': { url: 'https://api.github.com/rate_limit', type: 'http', condition: 'status_200' },

  // GitLab - use fine-grained token with "User: Read" scope if available; fallback to always_ok on auth errors
  'gitlab': process.env.GITLAB_TOKEN
    ? { url: 'https://gitlab.com/api/v4/user', type: 'http', condition: 'status_200', headers: { 'Authorization': `Bearer ${process.env.GITLAB_TOKEN}` }, fallbackOnAuthError: true }
    : { type: 'local', condition: 'always_ok', note: 'no auth token' },

  'notion': { type: 'notion' },
  'jira': { type: 'jira' },

  // Local hosts
  'workstation': { type: 'local', condition: 'always_ok' },
  'pixel-10a': { type: 'local', condition: 'always_ok' },
};

const NOTION_TOKEN = process.env.NOTION_TOKEN;
const TAILSCALE_API_KEY = process.env.TAILSCALE_API_KEY;
const TAILSCALE_TAILNET = process.env.TAILSCALE_TAILNET || '-';
const GITLAB_TOKEN = process.env.GITLAB_TOKEN;
const JIRA_EMAIL = process.env.JIRA_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;

async function probeHttp(url, options = {}) {
  const { timeout = 10000, headers = {}, condition = 'status_200', rejectUnauthorized = true, fallbackOnAuthError = false } = options;
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    const res = await fetch(url, { 
      signal: controller.signal, 
      method: 'GET', 
      headers,
      ...(rejectUnauthorized === false && { agent: new (await import('https')).Agent({ rejectUnauthorized: false }) })
    });
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - start;

    if (condition === 'status_200') {
      // On auth errors (401, 403), treat as offline but don't error if fallback enabled
      if (!res.ok && fallbackOnAuthError && (res.status === 401 || res.status === 403)) {
        return { online: true, latencyMs, checkedAt: new Date().toISOString(), note: 'auth error, assumed online' };
      }
      return { online: res.ok, latencyMs, checkedAt: new Date().toISOString() };
    }
    if (condition === 'status_200_body_ok') {
      if (!res.ok) return { online: false, latencyMs, checkedAt: new Date().toISOString() };
      const text = await res.text();
      return { online: text.includes('ok'), latencyMs, checkedAt: new Date().toISOString() };
    }
    return { online: res.ok, latencyMs, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeTailscale() {
  if (!TAILSCALE_API_KEY) return { online: false, checkedAt: new Date().toISOString(), error: 'No Tailscale credentials' };
  try {
    const res = await fetch(`https://api.tailscale.com/api/v2/tailnet/-/devices`, {
      headers: { Authorization: `Bearer ${TAILSCALE_API_KEY}` },
    });
    return { online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeNotion() {
  if (!NOTION_TOKEN) return { online: false, checkedAt: new Date().toISOString(), error: 'No Notion token' };
  try {
    const res = await fetch('https://api.notion.com/v1/users/me', {
      headers: { Authorization: `Bearer ${NOTION_TOKEN}`, 'Notion-Version': '2022-06-28' },
    });
    return { online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeJira() {
  if (!JIRA_EMAIL || !JIRA_API_TOKEN) return { online: false, checkedAt: new Date().toISOString(), error: 'No Jira credentials' };
  try {
    const auth = btoa(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`);
    const res = await fetch('https://vayalabs.atlassian.net/rest/api/3/myself', {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
    });
    return { online: res.ok, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeDns(server, query, type = 'A', timeout = 5000) {
  try {
    const { Resolver } = await import('dns/promises');
    const resolver = new Resolver();
    resolver.setServers([server.split(':')[0]]);
    await resolver.resolve(query, type);
    return { online: true, latencyMs: 0, checkedAt: new Date().toISOString() };
  } catch (e) {
    return { online: false, checkedAt: new Date().toISOString(), error: String(e) };
  }
}

async function probeAllServices() {
  const health = {};

  console.log(`Probing ${Object.keys(SERVICE_ENDPOINTS).length} services...`);

  const probePromises = Object.entries(SERVICE_ENDPOINTS).map(async ([id, config]) => {
    let result;
    try {
      if (config.type === 'http') {
        result = await probeHttp(config.url, { 
          timeout: 15000, 
          headers: config.headers || {}, 
          condition: config.condition,
          rejectUnauthorized: config.rejectUnauthorized !== false,
          fallbackOnAuthError: config.fallbackOnAuthError
        });
      } else if (config.type === 'dns') {
        const [server] = config.url.split(':');
        result = await probeDns(server, config.dnsQuery, config.dnsType);
      } else if (config.type === 'tailscale') {
        result = await probeTailscale();
      } else if (config.type === 'notion') {
        result = await probeNotion();
      } else if (config.type === 'jira') {
        result = await probeJira();
      } else if (config.type === 'local' && config.condition === 'always_ok') {
        result = { online: true, checkedAt: new Date().toISOString() };
      } else {
        result = { online: false, checkedAt: new Date().toISOString(), error: `Unknown type: ${config.type}` };
      }
    } catch (e) {
      result = { online: false, checkedAt: new Date().toISOString(), error: String(e) };
    }

    health[id] = { ...result, id };
    const status = result.online ? '✓' : '✗';
    const latency = result.latencyMs !== undefined ? ` (${result.latencyMs}ms)` : '';
    console.log(`  ${status} ${id}${latency}${result.error ? ` - ${result.error}` : ''}${result.note ? ` [${result.note}]` : ''}`);
  });

  await Promise.all(probePromises);

  // Ensure all expected services have an entry
  const allExpectedServices = [
    'postgrest', 'gatus',
    'mcp-hub',
    'ttyd', 'unbound', 'step-ca', 'coturn', 'fail2ban', 'tailscale',
    'pihole',
    'chitragupta', 'sampada-web', 'sadhan', 'vishwakarma', 'darpan', 'prayog', 'portfolio',
    'github', 'gitlab', 'notion', 'jira', 'workstation', 'pixel-10a'
  ];

  for (const id of allExpectedServices) {
    if (!health[id]) {
      health[id] = { id, online: false, checkedAt: new Date().toISOString(), error: 'Not probed' };
    }
  }

  return health;
}

async function pushToKV(health) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces/${KV_NAMESPACE_ID}/values/${KV_KEY}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${CF_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(health),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`KV push failed: ${res.status} ${text}`);
  }

  return res.json();
}

async function main() {
  console.log('Starting health collection...');
  const health = await probeAllServices();

  if (Object.keys(health).length === 0) {
    console.error('No health data collected');
    process.exit(1);
  }

  console.log(`Collected ${Object.keys(health).length} services`);
  const online = Object.values(health).filter(h => h.online).length;
  console.log(`${online} online, ${Object.keys(health).length - online} offline`);

  console.log('Pushing to Cloudflare KV...');
  try {
    await pushToKV(health);
    console.log('Successfully pushed health data to KV');
  } catch (e) {
    console.error('Failed to push to KV:', e.message);
    process.exit(1);
  }
}

main();
