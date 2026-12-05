/** ============================================================================
 *  EXPERIENCE DATA — Grounded in the resume (Dec 2026)
 *  Lloyds (data analyst) ← the through-line. Everything before 2023 was
 *  operations and people leadership — that is the honest arc.
 *  ============================================================================ */

import type { Experience } from '../types';

export const EXPERIENCE: Experience[] = [
  {
    role: 'Senior Data Analyst',
    company: 'Lloyds Technology Centre · Banking & Finance',
    period: 'Dec 2023 — Present',
    location: 'Hyderabad, India',
    stack: ['Python', 'SQL', 'BigQuery', 'Power BI (DAX)', 'Looker', 'Tableau', 'GCP', 'Microsoft Fabric', 'Power Automate', 'Jira Align'],
    highlights: [
      'Built a Python automation matching open job IDs to best-fit candidates by grade, top-3 core skills and secondary-skill overlap — new hires land in the right teams faster',
      'Drove enterprise Looker adoption by automating ServiceNow ticket resolution, provisioning Looker projects and roles, and triggering AD-group creation for role-based access',
      'Cut the Tableau→Power BI/Looker migration by extracting workbooks, data sources and calculations via the Tableau REST API and auto-generating Power BI data models',
      'Rebuilt the Tableau estate in Power BI — reusable template dashboards covering 300–400 internal views by unit, location and period, on a ~1.7 GB dataset bound for Microsoft Fabric',
      'Wrote BigQuery stored procedures and semantic models powering AI/Copilot dashboards with row/column-level PII security, keeping sensitive data restricted to authorized users',
      'Ran high-confidentiality HC/PII data under GDPR guardrails; used 7B-parameter local LLMs (Copilot/OpenCode via MCP) on VMs to keep sensitive data off third-party APIs',
    ],
    metrics: [
      '~4,000 stakeholder PDF reports distributed monthly',
      '300–400 Tableau views migrated to Power BI',
    ],
  },
  {
    role: 'Independent Builder — Vaya Labs',
    company: 'Self-founded, open source + commercial',
    period: '2022 — Present',
    location: 'Hyderabad, India',
    stack: ['TypeScript', 'React', 'Next.js', 'Cloudflare Workers', 'Supabase', 'D1', 'PostgreSQL', 'Terraform', 'Tailscale'],
    highlights: [
      'Shipped 9 live and open-source products across SaaS, AI tooling and self-hosted infrastructure — Chitragupta, Sampada, Sadhan, Vishwakarma, Darpan, Udhyam and more',
      'Operate a two-node production homelab: PostgreSQL 16, PostgREST, Pi-hole/Unbound DNS, step-ca internal CA, Gatus monitoring, Cloudflare Tunnels',
      'Created Manacitra — a live map of the entire estate (this site) with real health checks, dependency graph and animated request flows',
      'Open-sourced Sampada, a debt-to-wealth finance OS; led its Nov 2026 cutover from Rails/Sidekiq/Redis to edge Workers + D1/R2',
    ],
    metrics: [
      '9 products shipped',
      '25 services monitored live',
    ],
  },
  {
    role: 'Freelance HR Consultant',
    company: 'Continental Tele Services',
    period: 'Mar 2022 — May 2022',
    location: 'Remote',
    stack: ['Google Sheets', 'HRMS', 'Excel'],
    highlights: [
      'Built and maintained the company HRMS on Google Sheets as an independent engagement',
    ],
  },
  {
    role: 'Team Leader, QC Operations',
    company: 'Wicked Ride Adventure Services Pvt. Ltd.',
    period: 'Dec 2019 — Feb 2020',
    location: 'Hyderabad, India',
    stack: ['Quality Operations', 'Work-order Tracking', 'Excel'],
    highlights: [
      'Led quality-control operations, work-order tracking and cross-department issue resolution',
    ],
  },
  {
    role: 'Senior HR Administrator',
    company: 'Automotive Manufacturers Pvt. Ltd.',
    period: 'Sep 2016 — Nov 2019',
    location: 'Hyderabad, India',
    stack: ['HR Operations', 'Labor Law Compliance', 'Excel'],
    highlights: [
      'Managed employee lifecycle processes and labor-law compliance across HR operations',
    ],
  },
];

export const EDUCATION = [
  {
    degree: 'MBA — HR & Operations',
    institution: 'Biju Patnaik University of Technology, Rourkela',
    year: '2016',
  },
  {
    degree: 'B.Tech — Mechanical Engineering',
    institution: 'Biju Patnaik University of Technology, Rourkela',
    year: '2014',
  },
];

export const CERTIFICATIONS = [
  'Google Data Analytics (Cursa Learning)',
  'Python, NumPy & Pandas (Great Learning)',
  'MySQL (Cursa Learning)',
];

export const PERSONAL_LINE = 'Outside the terminal: running long distances, homelab tinkering, and reading papers on systems and ML.';
