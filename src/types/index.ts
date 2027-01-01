/** ============================================================================
 *  PORTFOLIO TYPES — Single source of truth for data shapes
 *  ============================================================================ */

/** Tier/zone in the infrastructure */
export interface Tier {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  x: number;
  z: number;
  services: Service[];
}

/** Individual service/node */
export interface Service {
  id: string;
  name: string;
  type: string;
  logo?: string;
  color: string;
  h?: number;
  desc: string;
  url?: string;
  repoUrl?: string;
  meta?: Record<string, string>;
  /** Computed at runtime */
  criticality?: 'critical' | 'high' | 'medium' | 'low';
  health?: HealthStatus;
  requestPaths?: RequestPath[];
}

/** Health check result */
export interface HealthStatus {
  online: boolean;
  checked_at: string;
  latency_ms?: number;
  error?: string;
}

/** Request flow path for Flow View */
export interface RequestPath {
  id: string;
  label: string;
  steps: string[];           // Service IDs in order
  color: string;
  particleSpeed?: number;    // Relative speed for animation
}

/** Connection between services */
export interface Connection {
  from: string;
  to: string;
  label: string;
  type?: 'sync' | 'async' | 'stream' | 'dns';
  /** What happens to `from` when `to` fails. */
  onFailure: 'down' | 'degraded' | 'none';
}

/** Full infrastructure data */
export interface InfrastructureData {
  zones: Tier[];
  connections: Connection[];
  requestPaths: RequestPath[];
  generated_at: string;
  stats: {
    total_services: number;
    online: number;
    zones: number;
    connections: number;
  };
  health: Record<string, HealthStatus>;
}

/** GitHub stats (live) */
export interface GitHubStats {
  user: {
    login: string;
    name: string;
    avatarUrl: string;
    bio: string;
    followers: number;
    following: number;
  };
  repositories: {
    total: number;
    stars: number;
    forks: number;
    languages: LanguageStat[];
    topRepos: RepoStat[];
  };
  contributions: {
    total: number;
    currentStreak: number;
    longestStreak: number;
    weeks: ContributionWeek[];
  };
}

export interface LanguageStat {
  language: string;
  bytes: number;
  percentage: number;
  color: string;
}

export interface RepoStat {
  name: string;
  description: string;
  url: string;
  stars: number;
  forks: number;
  primaryLanguage: string;
  updatedAt: string;
}

export interface ContributionWeek {
  weekStart: string;
  contributionDays: ContributionDay[];
}

export interface ContributionDay {
  date: string;
  count: number;
  color: string;
}

/** Experience/role */
export interface Experience {
  role: string;
  company: string;
  period: string;
  location: string;
  stack: string[];
  highlights: string[];
  metrics?: string[];
}

/** Project for showcase */
export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  architectureDescription: string;
  stack: string[];
  metrics?: { label: string; value: string }[];
  liveUrl?: string;
  repoUrl?: string;
  imageUrl?: string;
  tier: 'app' | 'infra' | 'data' | 'ai';
  featured: boolean;
}

/** Navigation item */
export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}