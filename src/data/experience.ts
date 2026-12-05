/** ============================================================================
 *  EXPERIENCE DATA — Minimal, credible, scannable
 *  ============================================================================ */

import type { Experience } from '../types';

export const EXPERIENCE: Experience[] = [
  {
    role: 'Senior Data Analyst / AI Architect',
    company: 'Lloyds Banking Group',
    period: '2022 — Present',
    location: 'Hyderabad, India (Remote)',
    stack: ['Python', 'SQL', 'PySpark', 'Databricks', 'Airflow', 'DBT', 'LLMs', 'RAG', 'Vector DBs', 'MLflow'],
    highlights: [
      'Built and operate 25+ production services across data, AI, and infra tiers (visualized in Manacitra)',
      'Designed MCP Hub: orchestration layer for 23 AI agents across 21 skills, unified tool API for LLMs',
      'Architected Sadhan: AI career platform with RAG pipelines, pgvector embeddings, multi-agent workflows',
      'Own end-to-end: data platforms (Databricks/Spark), ML pipelines, infra (K8s, Cloudflare, Tailscale), observability',
    ],
    metrics: [
      'Reduced report generation time 90% (hours → minutes) via materialized views + incremental DBT models',
      'Cut cloud spend 35% by rightsizing Databricks clusters + spot instances + auto-scaling policies',
      'Zero-downtime migration of 12TB PostgreSQL to Cloudflare D1 + Supabase (dual-write + CDC)',
    ],
  },
  {
    role: 'Data Engineer / Platform Lead',
    company: 'Vaya Labs (Self-founded)',
    period: '2020 — 2022',
    location: 'Hyderabad, India',
    stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Rails', 'Docker', 'Cloudflare', 'GitHub Actions', 'Terraform'],
    highlights: [
      'Founded Vaya Labs: built 7 production apps (Chitragupta, Sampada, Sadhan, Vishwakarma, Darpan, Prayog, Portfolio)',
      'Designed homelab infrastructure: 2 physical servers, Tailscale mesh, Pi-hole/Unbound DNS, step-ca PKI, Gatus monitoring',
      'Created Manacitra: live infrastructure topology map with real-time health, dependency graph, request flow visualization',
      'All apps deployed via GitHub Actions → Cloudflare (Workers/Pages/Tunnels) + self-hosted Docker on oradb/oradev',
    ],
    metrics: [
      '7 apps, 25 services, 99.2% combined uptime (30d)',
      'Sub-50ms P95 cold starts on Cloudflare Workers',
      'Zero external dependencies for core infra (self-hosted DB, DNS, VPN, CA, monitoring)',
    ],
  },
  {
    role: 'Software Engineer',
    company: 'Previous Company',
    period: '2018 — 2020',
    location: 'Bangalore, India',
    stack: ['Java', 'Spring Boot', 'Kafka', 'Cassandra', 'Kubernetes', 'Prometheus', 'Grafana'],
    highlights: [
      'Built event-driven microservices processing 50M+ events/day for fintech transaction pipeline',
      'Designed CDC pipeline: Debezium → Kafka → Cassandra for real-time materialized views',
      'Implemented distributed tracing (Jaeger) + SLO-based alerting (Prometheus/Alertmanager)',
    ],
    metrics: [
      'P99 latency < 200ms at 50K RPM peak',
      'Zero data loss incidents in 18 months',
      'Reduced infra cost 40% via Kafka tiered storage + Cassandra compaction tuning',
    ],
  },
];

export const EDUCATION = {
  degree: 'B.Tech Computer Science',
  institution: 'JNTU Hyderabad',
  year: '2018',
};

export const PERSONAL_LINE = 'When not building systems, I\'m reading about distributed systems, tinkering with homelab hardware, or running long distances.';