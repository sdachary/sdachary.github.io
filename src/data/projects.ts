/** ============================================================================
 *  PROJECTS DATA — Featured work, grounded in the resume + repos
 *  FEATURED (in order): Chitragupta · Sampada · Vishwakarma · Manacitra
 *  Claims are limited to what ships and what the resume states.
 *  ============================================================================ */

import type { Project } from '../types';

export const PROJECTS: Project[] = [
  {
    id: 'chitragupta',
    name: 'Chitragupta',
    tagline: 'Multi-tenant ledger for Indian SMBs — GST/TDS built in',
    description: 'Business ledger covering income, expenses and investments with automatic settlements, bank reconciliation and GST/TDS reporting. Built for real operators: GSTR-1/3B preparation, party masters, and audit-ready trails.',
    architectureDescription: 'Vite + React frontend served from Cloudflare Pages. Hono + TypeScript API on the edge. Supabase (Postgres + Auth) with row-level tenant isolation. Multi-tenant from day one — one deployment, many businesses, no shared state between them.',
    stack: ['Vite', 'Hono', 'TypeScript', 'Cloudflare Pages', 'Supabase', 'PostgreSQL'],
    liveUrl: 'https://chitragupta.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/chitragupta',
    tier: 'app',
    featured: true,
  },
  {
    id: 'sampada',
    name: 'Sampada',
    tagline: 'Debt-to-wealth finance OS — payoff, SIP, rebalancing, budgets',
    description: 'Open-source personal finance OS: debt payoff plans, SIP step-ups, portfolio rebalancing, budgets and household sharing. Migrated Nov 2026 from Rails/Sidekiq/Redis to an edge Worker with D1/R2 — same product, fraction of the ops burden.',
    architectureDescription: 'React 19 + Vite SPA on Cloudflare Pages. Hono Worker API backed by D1 (SQLite at the edge) and R2 for assets. Passkey auth, BYOK AI keys (bring-your-own LLM), Telegram bot companion. Terraform-managed infrastructure, one-command deploys.',
    stack: ['React 19', 'Vite', 'Hono', 'TypeScript', 'Cloudflare Workers', 'D1', 'R2', 'Terraform'],
    liveUrl: 'https://sampada.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/sampada',
    tier: 'app',
    featured: true,
  },
  {
    id: 'vishwakarma',
    name: 'Vishwakarma',
    tagline: 'Self-service provisioning portal — keys, credentials, service catalogue',
    description: 'Internal developer platform: one place for OCI credentials, API keys, the service catalogue and the order pipeline for self-hosted services. Replaced ad-hoc "can someone give me access to X" with a request flow and an audit trail.',
    architectureDescription: 'Static frontend on Cloudflare Pages (vanilla HTML/CSS/JS, no build step). Cloudflare Worker API backed by Supabase Postgres 16. Better-Auth for sessions. Secrets never touch client code — every privileged read goes through the Worker with row-level checks.',
    stack: ['Cloudflare Pages', 'Cloudflare Workers', 'Supabase', 'PostgreSQL 16', 'Better-Auth'],
    liveUrl: 'https://vishwakarma.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/vishwakarma',
    tier: 'infra',
    featured: true,
  },
  {
    id: 'manacitra',
    name: 'Manacitra',
    tagline: 'Manacitra — live infrastructure topology, 25 services, 6 tiers',
    description: 'Every node you see on this page is real: the same map renders the production estate — two servers, a tailnet, Pi-hole DNS, Cloudflare edge — with health polled live from Gatus and served through this site\'s Worker.',
    architectureDescription: 'This page. React + SVG architecture view, React Flow topology explorer, and a canvas particle view of request paths. Health is probed every 5 minutes (Gatus → Cloudflare KV → /api/health). The map is the documentation — if a node is red, something is actually down.',
    stack: ['React', 'TypeScript', 'Canvas', 'React Flow', 'Cloudflare Worker', 'Gatus', 'KV'],
    metrics: [
      { label: 'Services tracked', value: '25' },
      { label: 'Tiers', value: '6' },
      { label: 'Views', value: '3' },
    ],
    liveUrl: 'https://sdachary.github.io/manacitra.html',
    repoUrl: 'https://github.com/sdachary/sdachary.github.io',
    tier: 'infra',
    featured: true,
  },
  {
    id: 'sadhan',
    name: 'Sadhan',
    tagline: 'AI career platform — govt-job alerts, tracking, AI-assisted CVs',
    description: 'Career platform for Indian job seekers: government job alerts, application tracking and AI-assisted CV tooling. Next.js on the frontend, Supabase behind it, AI features layered on top of the MCP Hub toolchain.',
    architectureDescription: 'Next.js (App Router) on Cloudflare Pages. Supabase (Postgres + Auth) for persistence. AI features routed through MCP Hub — 21 skills, 23 agents — for CV review, interview drills and gap analysis.',
    stack: ['Next.js', 'React', 'TypeScript', 'Supabase', 'Cloudflare Pages', 'MCP Hub'],
    liveUrl: 'https://sadhan.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/sadhan',
    tier: 'ai',
    featured: false,
  },
  {
    id: 'mcp-hub',
    name: 'MCP Hub',
    tagline: 'AI orchestration — 21 skills, 23 agents, multi-provider routing',
    description: 'Model Context Protocol hub that orchestrates specialized agents across skills: code, docs, data, infra. Multi-provider model routing, DAG workflows, memory-augmented agents. The brain behind every AI feature I ship.',
    architectureDescription: 'Python (FastAPI) + SQLite + MCP over SSE. Agent registry with dynamic skill loading; each skill is an isolated module with tools, prompts and resources. Runs on my own hardware — the same oradev box that powers this site’s demos.',
    stack: ['Python', 'FastAPI', 'SQLite', 'MCP/SSE'],
    metrics: [
      { label: 'Skills', value: '21' },
      { label: 'Agents', value: '23' },
    ],
    repoUrl: 'https://github.com/sdachary/mcp-hub',
    tier: 'ai',
    featured: false,
  },
  {
    id: 'darpan',
    name: 'Darpan',
    tagline: 'DPDP compliance audits — AI-generated privacy reports',
    description: 'Point it at a site or repo, get a DPDP-aligned privacy audit: data-handling gaps, missing notices, risk-scored findings and a remediation PDF. Built for the compliance work I see drowning teams.',
    architectureDescription: 'React + Vite frontend on Cloudflare Pages. Hono Worker API. D1 for scan history and findings. Claude/GPT via MCP Hub for report generation. Cron-triggered rescans with diff reports.',
    stack: ['React', 'Vite', 'Hono', 'TypeScript', 'Cloudflare Workers', 'D1'],
    liveUrl: 'https://darpan.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/darpan',
    tier: 'app',
    featured: false,
  },
  {
    id: 'homelab',
    name: 'AcharyLab — Homelab & Tailnet',
    tagline: 'Two servers, one tailnet, zero trust',
    description: 'Self-hosted everything: PostgreSQL 16, PostgREST, Pi-hole + Unbound DNS, step-ca internal CA, Gatus monitoring, Cloudflare Tunnels. Encrypted nightly backups, SOPS-managed secrets, everything reproducible.',
    architectureDescription: 'Two VMs (OCI) + Fedora workstation on a Tailscale mesh. Docker + Compose on both. Caddy ingress, fail2ban, coturn for WebRTC. Gatus → Telegram alerts. Manacitra renders the whole thing live — scroll up to the map.',
    stack: ['OCI', 'Docker', 'Tailscale', 'PostgreSQL', 'Pi-hole', 'step-ca', 'Caddy', 'SOPS'],
    repoUrl: 'https://github.com/sdachary/acharylab-knowledge',
    tier: 'infra',
    featured: false,
  },
];

export function getFeaturedProjects(): Project[] {
  return PROJECTS.filter(p => p.featured);
}

export function getProjectsByTier(tier: Project['tier']): Project[] {
  return PROJECTS.filter(p => p.tier === tier);
}

export function getProjectById(id: string): Project | undefined {
  return PROJECTS.find(p => p.id === id);
}
