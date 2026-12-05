// Portfolio Worker - Combined contact form + Manacitra architecture data
import { generateManacitraData } from './manacitra';

export interface Env {
  NOTION_TOKEN?: string;
  NOTION_DATABASE_ID?: string;
  RATE_LIMIT?: KVNamespace;
  MANACITRA_KV?: KVNamespace;
  // Manacitra probe env vars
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
  JIRA_URL?: string;
  JIRA_EMAIL?: string;
  JIRA_API_TOKEN?: string;
  PROMETHEUS_URL?: string;
}

const ALLOWED_ORIGINS = ['https://sdachary.github.io', 'http://localhost:5173', 'http://localhost:4173'];

const NAME_FIELD = 'Name';
const EMAIL_FIELD = 'Email';
const MESSAGE_FIELD = 'Message';

const NOTION_API_URL = 'https://api.notion.com/v1/pages';

const FIELD_MAX = { name: 100, email: 254, message: 5000 };
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

// Rate limiting (shared)
export async function isRateLimited(env: Env, ip: string): Promise<boolean> {
  const kv = env.RATE_LIMIT;
  if (!kv) return isRateLimitedLocal(ip);
  const key = `rl:${ip}`;
  const count = Number(await kv.get(key) ?? '0') + 1;
  await kv.put(key, String(count), { expirationTtl: Math.ceil(RATE_LIMIT_WINDOW_MS / 1000) });
  return count > RATE_LIMIT_MAX;
}

export function isRateLimitedLocal(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 10_000) {
    for (const [key, times] of hits) {
      if (times.every(t => now - t >= RATE_LIMIT_WINDOW_MS)) hits.delete(key);
    }
  }
  return false;
}

function clientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function isAllowedOrigin(origin: string): boolean {
  return ALLOWED_ORIGINS.includes(origin) || /^https:\/\/[a-z0-9.-]+\.sdachary\.github\.io$/.test(origin);
}

function cleanField(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

function corsHeaders(origin: string): Record<string, string> {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

async function appendToNotion(env: Env, name: string, email: string, message: string): Promise<{ ok: boolean; detail: string }> {
  if (!env.NOTION_TOKEN || !env.NOTION_DATABASE_ID) {
    return { ok: false, detail: 'worker not configured (NOTION_TOKEN / NOTION_DATABASE_ID missing)' };
  }
  const res = await fetch(NOTION_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.NOTION_TOKEN}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28',
    },
    body: JSON.stringify({
      parent: { database_id: env.NOTION_DATABASE_ID },
      properties: {
        [NAME_FIELD]: { title: [{ text: { content: name } }] },
        [EMAIL_FIELD]: { email },
        [MESSAGE_FIELD]: { rich_text: [{ text: { content: message } }] },
      },
    }),
  });
  const detail = await res.text();
  return { ok: res.ok, detail };
}

// Contact form handler
async function handleContact(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin') || '';

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  if (origin && !isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403, headers: { ...corsHeaders(''), 'Content-Type': 'application/json' },
    });
  }

  const headers = corsHeaders(origin);

  if (await isRateLimited(env, clientIp(request))) {
    return new Response(JSON.stringify({ error: 'Too many requests, try again later' }), {
      status: 429,
      headers: { ...headers, 'Content-Type': 'application/json', 'Retry-After': '600' },
    });
  }

  try {
    const body: Record<string, unknown> = await request.json();
    const { name, email, message, website } = body as { name?: unknown; email?: unknown; message?: unknown; website?: unknown };

    // Honeypot
    if (typeof website === 'string' && website.length > 0) {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200, headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const cleanName = cleanField(name, FIELD_MAX.name);
    const cleanEmail = cleanField(email, FIELD_MAX.email);
    const cleanMessage = cleanField(message, FIELD_MAX.message);

    if (!cleanName || !cleanEmail || !cleanMessage || !EMAIL_RE.test(cleanEmail)) {
      return new Response(JSON.stringify({ error: 'name, valid email, and message are required' }), {
        status: 400, headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const result = await appendToNotion(env, cleanName, cleanEmail, cleanMessage);
    if (!result.ok) {
      console.error('Notion rejected:', result.detail);
      return new Response(JSON.stringify({ error: 'Notion rejected the submission' }), {
        status: 502, headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200, headers: { ...headers, 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500, headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
}

// Manacitra data handler
async function handleManacitra(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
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
}

// Health check handler
async function handleHealth(): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
  };

  return new Response(JSON.stringify({ ok: true, timestamp: new Date().toISOString() }), { headers: corsHeaders });
}

// GitHub stats handler
async function handleGitHubStats(env: Env): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=3600, stale-while-revalidate=7200',
  };

  if (!env.GITHUB_TOKEN) {
    return new Response(JSON.stringify({ error: 'GitHub token not configured' }), {
      status: 503,
      headers: corsHeaders,
    });
  }

  // Debug: log token prefix
  console.log('GITHUB_TOKEN prefix:', env.GITHUB_TOKEN?.substring(0, 10));

  try {
    const headers = {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'portfolio-worker',
    };

    // Fetch user repos to calculate language stats
    const reposRes = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner', { headers });
    if (!reposRes.ok) {
      const errorText = await reposRes.text();
      console.error('GitHub repos fetch failed:', reposRes.status, errorText);
      throw new Error(`GitHub repos fetch failed: ${reposRes.status} - ${errorText}`);
    }
    const repos = await reposRes.json();

    // Fetch language stats for each repo (batched)
    const languageBytes: Record<string, number> = {};
    const repoStats: Array<{
      name: string;
      description: string;
      url: string;
      stars: number;
      forks: number;
      primaryLanguage: string;
      updatedAt: string;
    }> = [];

    for (const repo of repos.slice(0, 30)) { // Limit to 30 most recent repos
      if (repo.fork) continue;

      // Get languages for this repo
      const langRes = await fetch(`https://api.github.com/repos/${repo.full_name}/languages`, { headers });
      if (langRes.ok) {
        const langs = await langRes.json();
        for (const [lang, bytes] of Object.entries(langs)) {
          languageBytes[lang] = (languageBytes[lang] || 0) + (bytes as number);
        }
      }

      // Build repo stat
      repoStats.push({
        name: repo.name,
        description: repo.description || '',
        url: repo.html_url,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        primaryLanguage: repo.language || 'Unknown',
        updatedAt: repo.updated_at,
      });
    }

    // Sort repos by stars desc, then updated desc
    repoStats.sort((a, b) => b.stars - a.stars || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    // Compute language percentages
    const totalBytes = Object.values(languageBytes).reduce((a, b) => a + b, 0);
    const languageColors: Record<string, string> = {
      TypeScript: '#3178c6',
      JavaScript: '#f1e05a',
      Python: '#3572A5',
      Rust: '#dea584',
      Go: '#00ADD8',
      Java: '#b07219',
      'C++': '#f34b7d',
      C: '#555555',
      HTML: '#e34c26',
      CSS: '#563d7c',
      Shell: '#89e051',
      Dockerfile: '#384d54',
      Makefile: '#427819',
      Vue: '#41b883',
      Svelte: '#ff3e00',
      Kotlin: '#A97BFF',
      Swift: '#FA7343',
      Ruby: '#701516',
      PHP: '#4F5D95',
      Scala: '#c22d40',
      R: '#198CE7',
      Julia: '#a270ba',
    };

    const languages = Object.entries(languageBytes)
      .map(([language, bytes]) => ({
        language,
        bytes,
        percentage: totalBytes > 0 ? Math.round((bytes / totalBytes) * 1000) / 10 : 0,
        color: languageColors[language] || '#888888',
      }))
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 15);

    return new Response(JSON.stringify({ languages, topRepos: repoStats.slice(0, 10) }), { headers: corsHeaders });
  } catch (e) {
    console.error('GitHub stats fetch failed:', e);
    return new Response(JSON.stringify({ error: 'Failed to fetch GitHub stats', detail: String(e) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}

// Main router
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Route based on path
    if (path === '/api/manacitra' || path === '/api/manacitra/') {
      return handleManacitra(request, env);
    }
    if (path === '/api/contact' || path === '/api/contact/') {
      return handleContact(request, env);
    }
    if (path === '/api/health' || path === '/api/health/') {
      return handleHealth();
    }
    if (path === '/api/github-stats' || path === '/api/github-stats/') {
      return handleGitHubStats(env);
    }

    // Default: 404
    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  },
};