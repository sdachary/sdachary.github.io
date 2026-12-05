/** ============================================================================
 *  PROJECTS DATA — Featured work for the portfolio
 *  ============================================================================ */

import type { Project } from '../types';

export const PROJECTS: Project[] = [
  {
    id: 'manacitra',
    name: 'Manacitra',
    tagline: 'Live infrastructure topology — 25 services, 6 tiers, real-time health',
    description: 'A real-time visual map of my entire production estate. Every node is a service I built and operate. Shows tiered architecture (Edge, Data, AI, DNS, External, Home), live health status, dependency graph, and animated request flows.',
    architectureDescription: 'Tiered architecture diagram with three interactive views: Architecture (default scannable diagram), Graph (force-directed topology explorer), Flow (animated request paths with particle simulation). Backend: Cloudflare Worker polling GitLab/Gatus/Gatus for health, pushing to KV. Frontend: React + SVG/Canvas with Motion animations. Data updates every 5 minutes via cron.',
    stack: ['React', 'TypeScript', 'SVG', 'Canvas', 'Motion', 'Cloudflare Workers', 'GitLab API', 'Gatus', 'KV'],
    metrics: [
      { label: 'Services Monitored', value: '25' },
      { label: 'Tiers', value: '6' },
      { label: 'Health Checks/5min', value: '25' },
      { label: 'Uptime (30d)', value: '99.2%' },
    ],
    liveUrl: 'https://sdachary.github.io/manacitra.html',
    repoUrl: 'https://github.com/sdachary/sdachary.github.io/tree/main/portfolio/src/manacitra',
    tier: 'infra',
    featured: true,
  },
  {
    id: 'sadhan',
    name: 'Sadhan',
    tagline: 'AI career platform — Next.js 16, RAG pipelines, vector search',
    description: 'An AI-native career platform that helps engineers navigate growth. Uses RAG over curated career content, vector embeddings for semantic search, and multi-agent orchestration via MCP Hub. Real-time chat with streaming responses, citation tracking, and personalized learning paths.',
    architectureDescription: 'Next.js 16 (App Router) on Cloudflare Pages. PostgreSQL + pgvector for embeddings. MCP Hub orchestrates 21 skills/23 agents for resume analysis, interview prep, skill gap detection. Redis for session/caching. PostgREST for typed API layer. Health monitored via Gatus → Manacitra.',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'PostgreSQL', 'pgvector', 'Redis', 'MCP Hub', 'Cloudflare Pages', 'PostgREST'],
    metrics: [
      { label: 'Agents Orchestrated', value: '23' },
      { label: 'Skills Available', value: '21' },
      { label: 'Embedding Dimensions', value: '1536' },
      { label: 'P95 Latency', value: '~1.2s' },
    ],
    liveUrl: 'https://sadhan.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/sadhan',
    tier: 'ai',
    featured: true,
  },
  {
    id: 'chitragupta',
    name: 'Chitragupta',
    tagline: 'Business ledger — GST/TDS compliance, Hono + Vite + TypeScript',
    description: 'A production-grade business ledger for Indian GST/TDS compliance. Invoice generation, GSTR-1/3B filing prep, TDS calculation, party master management. Built for real clients, handling thousands of invoices. Clean architecture with domain-driven design, comprehensive test coverage.',
    architectureDescription: 'Hono (TypeScript) on Cloudflare Workers. SQLite (D1) for persistence. Vite + React for admin UI. Zod for validation. OpenAPI spec generated from routes. CI/CD via GitHub Actions → Cloudflare Workers. Structured logging with Pino. Feature flags for gradual rollouts.',
    stack: ['Hono', 'TypeScript', 'React', 'Vite', 'Cloudflare Workers', 'D1 (SQLite)', 'Zod', 'Pino'],
    metrics: [
      { label: 'Invoices Processed', value: '5,000+' },
      { label: 'GSTR Filings Supported', value: 'GSTR-1, 3B' },
      { label: 'Test Coverage', value: '87%' },
      { label: 'Cold Start (P95)', value: '~45ms' },
    ],
    liveUrl: 'https://chitragupta.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/chitragupta',
    tier: 'app',
    featured: true,
  },
  {
    id: 'mcp-hub',
    name: 'MCP Hub',
    tagline: 'AI orchestration layer — 21 skills, 23 agents, unified API',
    description: 'Model Context Protocol hub that orchestrates 23 specialized agents across 21 skills. Provides unified API for LLMs to invoke tools: GitHub, Jira, Notion, PostgreSQL, file ops, browser automation, code execution, and custom business logic. Self-hosted on oradev with Tailscale access.',
    architectureDescription: 'TypeScript MCP server (stdio + HTTP). Agent registry with dynamic skill loading. Each skill = isolated module with tools, prompts, resources. OAuth2 + JWT for auth. Rate limiting per client. Health endpoints scraped by Gatus. WebSocket for streaming tool results. Deployed via Docker on oradev.',
    stack: ['TypeScript', 'MCP SDK', 'Node.js', 'Docker', 'Tailscale', 'OAuth2', 'Redis', 'Gatus'],
    metrics: [
      { label: 'Skills', value: '21' },
      { label: 'Agents', value: '23' },
      { label: 'Tools Exposed', value: '150+' },
      { label: 'Uptime (30d)', value: '99.8%' },
    ],
    liveUrl: undefined,
    repoUrl: 'https://github.com/sdachary/mcp-hub',
    tier: 'ai',
    featured: true,
  },
  {
    id: 'sampada',
    name: 'Sampada',
    tagline: 'Personal finance OS — Rails, PostgreSQL, multi-currency, Plaid',
    description: 'Full-featured personal finance platform. Multi-account aggregation via Plaid, automatic categorization, budgeting with rollover, investment tracking, net worth projections, tax reports. Multi-currency with daily FX rates. Family sharing with role-based access.',
    architectureDescription: 'Rails 7.1 (API mode) + React/TypeScript frontend. PostgreSQL with advisory locks for concurrent imports. Sidekiq for background jobs (Plaid sync, FX rates, report generation). Encrypted credentials (attr_encrypted). RSpec + Capybara test suite. Deployed via Docker on oradb.',
    stack: ['Rails 7.1', 'React', 'TypeScript', 'PostgreSQL', 'Sidekiq', 'Plaid API', 'Docker', 'RSpec'],
    metrics: [
      { label: 'Accounts Tracked', value: '12' },
      { label: 'Transactions/Month', value: '~2,000' },
      { label: 'Currencies Supported', value: '8' },
      { label: 'Test Suite Time', value: '~3 min' },
    ],
    liveUrl: 'https://sampada.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/sampada',
    tier: 'app',
    featured: false,
  },
  {
    id: 'vishwakarma',
    name: 'Vishwakarma',
    tagline: 'Provisioning portal — Cloudflare Pages + Supabase, zero-ops',
    description: 'Self-service infrastructure provisioning for team members. Request databases, buckets, KV namespaces, secrets. Approval workflow with Slack notifications. Terraform plans generated and applied via GitHub Actions. Audit trail for every resource.',
    architectureDescription: 'React + TypeScript on Cloudflare Pages. Supabase (PostgreSQL + Auth + Realtime) for state. GitHub Actions workflow_dispatch for Terraform apply. OPA policies for guardrails. Slack webhook notifications. Cloudflare API for resource creation. All infra-as-code in repo.',
    stack: ['React', 'TypeScript', 'Cloudflare Pages', 'Supabase', 'Terraform', 'GitHub Actions', 'OPA', 'Slack API'],
    metrics: [
      { label: 'Resources Provisioned', value: '50+' },
      { label: 'Avg Provision Time', value: '~3 min' },
      { label: 'Policy Checks', value: '12' },
      { label: 'Self-serve Rate', value: '92%' },
    ],
    liveUrl: 'https://vishwakarma.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/vishwakarma',
    tier: 'infra',
    featured: false,
  },
  {
    id: 'darpan',
    name: 'Darpan',
    tagline: 'DPDP compliance auditor — AI reports, Cloudflare D1, scheduled scans',
    description: 'Automated Digital Personal Data Protection (DPDP) Act compliance auditor. Scans codebases, databases, and configs for PII exposure. Generates AI-powered remediation reports with risk scores. Scheduled weekly scans with Slack/email alerts. Dashboard for tracking compliance posture over time.',
    architectureDescription: 'Hono + TypeScript on Cloudflare Workers. D1 (SQLite) for scan results and rules. Cron triggers for scheduled scans. LLM (via MCP Hub) for report generation. Rule engine with 50+ built-in patterns. Export to PDF/JSON. Webhooks for CI/CD integration.',
    stack: ['Hono', 'TypeScript', 'Cloudflare Workers', 'D1', 'MCP Hub', 'Cron Triggers', 'Slack API'],
    metrics: [
      { label: 'Built-in Rules', value: '50+' },
      { label: 'Scan Time (avg)', value: '~45s' },
      { label: 'Reports Generated', value: '200+' },
      { label: 'False Positive Rate', value: '< 5%' },
    ],
    liveUrl: 'https://darpan.vayalabs.in',
    repoUrl: 'https://github.com/sdachary/darpan',
    tier: 'app',
    featured: false,
  },
  {
    id: 'infra',
    name: 'Homelab & Tailnet Infrastructure',
    tagline: 'oradb (DB) + oradev (AI/Tools) + Pi-hole + Tailscale mesh',
    description: 'Two physical servers (oradb, oradev) connected via Tailscale mesh VPN. oradb: PostgreSQL 16, PostgREST, Sadhan Server, Gatus. oradev: MCP Hub, ttyd, Unbound, Tailscale, step-ca, coturn, fail2ban. Home network: Pi-hole DNS (1.9M blocklist), Unbound upstream. All services containerized, health-monitored via Gatus, visualized in Manacitra.',
    architectureDescription: 'Ubuntu Server + Docker Compose. Tailscale mesh (DERP + direct). Pi-hole + Unbound for split-horizon DNS. step-ca for internal TLS. Cloudflare Tunnel for selective public access. Gatus for health checks (HTTP, TCP, DNS, custom). Prometheus + Grafana for metrics (planned). Backups via restic to Cloudflare R2.',
    stack: ['Ubuntu', 'Docker', 'Tailscale', 'Pi-hole', 'Unbound', 'PostgreSQL', 'step-ca', 'Gatus', 'Cloudflare Tunnel', 'Restic', 'R2'],
    metrics: [
      { label: 'Nodes in Tailnet', value: '6' },
      { label: 'Services Monitored', value: '25' },
      { label: 'DNS Blocklist', value: '1.9M domains' },
      { label: 'Uptime (90d)', value: '99.5%' },
    ],
    liveUrl: undefined,
    repoUrl: 'https://github.com/sdachary/homelab',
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