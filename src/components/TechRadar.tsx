/** ============================================================================
 *  TECH RADAR - Motion-led radial rings + GitHub live stats
 *  Replaces the pentagon radar with animated rings: level legible at frame 0,
 *  motion adds life without being the only carrier of meaning.
 *  ============================================================================ */

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  GithubLogo,
} from '@phosphor-icons/react';
import { Icon } from './IconMap';
import { apiUrl } from '../config/api';
import type { LanguageStat } from '../types';
import { PROJECTS } from '../data/projects';

// --- Radar chart data (grounded in resume: Python/SQL/Power BI/Looker/Tableau/GCP/MCP) ---
const RADAR_QUADRANTS = [
  { id: 'languages', label: 'Languages & Query', icon: 'code', color: '#2563eb' },
  { id: 'bi', label: 'BI & Reporting', icon: 'database', color: '#16a34a' },
  { id: 'cloud', label: 'Data & Cloud', icon: 'server', color: '#d97706' },
  { id: 'ai', label: 'AI & Automation', icon: 'zap', color: '#a855f7' },
];

const SKILLS_DATA = {
  languages: [
    { name: 'Python', level: 92, years: 4, icon: 'code' },
    { name: 'SQL', level: 90, years: 5, icon: 'database' },
    { name: 'TypeScript', level: 78, years: 2, icon: 'code' },
    { name: 'JavaScript', level: 78, years: 3, icon: 'code' },
    { name: 'Bash', level: 75, years: 3, icon: 'terminal' },
  ],
  bi: [
    { name: 'Power BI (DAX)', level: 90, years: 2, icon: 'server' },
    { name: 'Looker', level: 88, years: 2, icon: 'server' },
    { name: 'Tableau', level: 82, years: 3, icon: 'server' },
    { name: 'Excel / Sheets', level: 90, years: 6, icon: 'database' },
    { name: 'Power Automate', level: 78, years: 2, icon: 'zap' },
  ],
  cloud: [
    { name: 'GCP / BigQuery', level: 85, years: 2, icon: 'server' },
    { name: 'Microsoft Fabric', level: 70, years: 1, icon: 'server' },
    { name: 'PostgreSQL', level: 80, years: 3, icon: 'database' },
    { name: 'Cloudflare', level: 78, years: 2, icon: 'globe' },
    { name: 'Spark / Databricks', level: 68, years: 2, icon: 'server' },
  ],
  ai: [
    { name: 'LLM Automation (Copilot/MCP)', level: 80, years: 1, icon: 'zap' },
    { name: 'Prompt Engineering', level: 80, years: 2, icon: 'zap' },
    { name: 'RAG Pipelines', level: 72, years: 1, icon: 'zap' },
    { name: 'Local LLMs (7B)', level: 70, years: 1, icon: 'zap' },
    { name: 'Semantic Modelling', level: 82, years: 2, icon: 'database' },
  ],
};

interface Props {
  className?: string;
}

const RING_LENGTH = 2 * Math.PI * 24;

const FEATURED_APPS = ['chitragupta', 'sampada', 'vishwakarma', 'sadhan']
  .map(id => PROJECTS.find(p => p.id === id)!)
  .filter(Boolean);

interface SkillRingProps {
  skill: { name: string; level: number; years: number; icon: string };
  color: string;
  index: number;
  isVisible: boolean;
}

/** A single radial ring: level is legible at rest, motion is a courtesy. */
function SkillRing({ skill, color, index, isVisible }: SkillRingProps) {
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - skill.level / 100);
  const center = 36;

  const ariaLabel = `${skill.name}: ${skill.level}% proficiency, ${skill.years} years`;

  return (
    <div
      className="skill-ring"
      role="img"
      aria-label={ariaLabel}
      style={{ '--ring-color': color, '--ring-offset': offset } as React.CSSProperties}
    >
      <motion.svg
        viewBox="0 0 72 72"
        className="skill-ring-svg"
        aria-hidden="true"
        initial={false}
        animate={isVisible && !prefersReduced ? { rotate: [-90, -90] } : {}}
      >
        <circle
          className="skill-ring-track"
          cx={center}
          cy={center}
          r={radius}
          stroke="var(--color-border)"
          strokeWidth={3}
          fill="none"
        />
        <motion.circle
          className="skill-ring-progress"
          cx={center}
          cy={center}
          r={radius}
          stroke="var(--ring-color)"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={isVisible && !prefersReduced ? { strokeDashoffset: offset } : { strokeDashoffset: offset }}
          transition={{ duration: 0.8, delay: index * 0.08, ease: [0.32, 0.72, 0, 1] }}
        />
      </motion.svg>
      <div className="skill-ring-label">
        <Icon name={skill.icon as any} size={13} weight="regular" aria-hidden="true" />
        <span className="skill-ring-name">{skill.name}</span>
        <span className="skill-ring-level">{skill.level}%</span>
      </div>
    </div>
  );
}

export default function TechRadar({ className = '' }: Props) {
  const [githubStats, setGithubStats] = useState<{ languages: LanguageStat[] } | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [activeQuadrant, setActiveQuadrant] = useState<string>('languages');
  const [quadrantVisible, setQuadrantVisible] = useState(false);
  const activeQuadrantColor = RADAR_QUADRANTS.find(q => q.id === activeQuadrant)?.color ?? RADAR_QUADRANTS[0].color;

  // Fetch GitHub stats (via worker or direct API)
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(apiUrl('/api/github-stats'));
        const data = res.ok ? await res.json() : null;
        if (Array.isArray(data?.languages) && data.languages.length > 0) {
          setGithubStats(data);
        } else {
          setStatsFailed(true);
        }
      } catch {
        setStatsFailed(true);
      }
    };
    fetchStats();
  }, []);

  // Stagger-in trigger when quadrant changes
  useEffect(() => {
    setQuadrantVisible(false);
    const t = setTimeout(() => setQuadrantVisible(true), 30);
    return () => clearTimeout(t);
  }, [activeQuadrant]);

  const skills = useMemo(
    () => SKILLS_DATA[activeQuadrant as keyof typeof SKILLS_DATA],
    [activeQuadrant]
  );

  return (
    <section id="tech-radar" className={`section tech-radar ${className}`} aria-labelledby="tech-radar-heading">
      <div className="container-wide">
        <motion.div className="section-header" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="section-kicker">01 — Toolkit</span>
          <h2 id="tech-radar-heading" className="section-title">Technical Radar</h2>
          <p className="section-subtitle">
            Languages and platforms I reach for, ranked by depth — plus live GitHub stats.
          </p>
        </motion.div>

        <div className="tech-radar-grid">
          {/* Left: Radial Rings Visualization */}
          <motion.div className="radar-card card-shell" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div className="card-core radar-core">
              <div className="radar-header">
                <h3>Skill Quadrants</h3>
                <div className="radar-quadrant-tabs" role="tablist">
                  {RADAR_QUADRANTS.map(q => (
                    <button
                      key={q.id}
                      className={`radar-tab ${activeQuadrant === q.id ? 'active' : ''}`}
                      onClick={() => setActiveQuadrant(q.id)}
                      role="tab"
                      aria-selected={activeQuadrant === q.id}
                      aria-controls={activeQuadrant === q.id ? `radar-panel-${q.id}` : undefined}
                      id={`radar-tab-${q.id}`}
                    >
                      <Icon name={q.icon as any} size={14} weight="regular" aria-hidden="true" />
                      <span>{q.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div
                id={`radar-panel-${activeQuadrant}`}
                className="radar-visualization"
                role="tabpanel" aria-label={`Skill rings for ${RADAR_QUADRANTS.find(q => q.id === activeQuadrant)?.label}`}>
                {skills.map((skill, i) => (
                  <SkillRing
                    key={skill.name}
                    skill={skill}
                    color={activeQuadrantColor}
                    index={i}
                    isVisible={quadrantVisible}
                  />
                ))}
              </div>

              <div className="radar-skills-list">
                {skills.map((skill, i) => (
                  <motion.div
                    key={skill.name}
                    className="radar-skill-row"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.06 }}
                  >
                    <div className="radar-skill-info">
                      <Icon name={skill.icon as any} size={14} weight="regular" style={{ color: 'var(--color-fg-muted)' }} />
                      <span>{skill.name}</span>
                    </div>
                    <div className="radar-skill-meter">
                      <div
                        className="radar-skill-bar"
                        style={{
                          '--level': `${skill.level}%`,
                          '--color': activeQuadrantColor,
                        } as React.CSSProperties}
                      />
                      <span className="radar-skill-meta">{skill.level}% · {skill.years}yr</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right: GitHub Live Stats */}
          <motion.div className="github-card card-shell" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '100ms' }}>
            <div className="card-core github-core">
              <div className="github-header">
                <div className="github-avatar">
                  <GithubLogo size={20} weight="regular" />
                </div>
                  <div>
                    <h3>Live on GitHub</h3>
                    <p className="github-handle">@sdachary</p>
                  </div>
                <a href="https://github.com/sdachary" target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                  <ArrowUpRight size={12} weight="regular" />
                  View Profile
                </a>
              </div>

              {githubStats ? (
                <div className="github-languages">
                  <h4>Languages by bytes — GitHub</h4>
                  <div className="github-logo-grid">
                    {githubStats.languages.slice(0, 6).map((lang) => {
                      const pct = Math.min(100, lang.percentage);
                      return (
                        <div
                          key={lang.language}
                          className="github-logo-container"
                          title={`${lang.language} — ${lang.percentage.toFixed(1)}% of committed bytes`}
                        >
                          <svg className="github-logo-ring" viewBox="0 0 56 56" aria-hidden="true">
                            <circle className="github-logo-ring-track" cx="28" cy="28" r="24" />
                            <circle
                              className="github-logo-ring-arc"
                              cx="28"
                              cy="28"
                              r="24"
                              stroke={lang.color}
                              strokeDasharray={RING_LENGTH}
                              strokeDashoffset={RING_LENGTH * (1 - pct / 100)}
                              transform="rotate(-90 28 28)"
                            />
                            <text className="github-logo-pct" x="28" y="28" textAnchor="middle" dominantBaseline="central">
                              {Math.round(lang.percentage)}%
                            </text>
                          </svg>
                          <span className="github-logo-name">{lang.language}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : statsFailed ? null : (
                <div className="github-loading" aria-hidden="true">
                  <div className="github-skeleton" />
                  <div className="github-skeleton" />
                  <div className="github-skeleton" />
                </div>
              )}

                  <div className="github-repos">
                    <h4>Featured Applications</h4>
                    <div className="featured-apps">
                      {FEATURED_APPS.map(app => (
                        <a
                          key={app.id}
                          href={app.liveUrl ?? app.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="featured-app"
                        >
                          <span className="featured-app-status" aria-hidden="true" />
                          <span className="featured-app-body">
                            <span className="featured-app-name">{app.name}</span>
                            <span className="featured-app-desc">{app.tagline}</span>
                          </span>
                          <ArrowUpRight size={14} weight="regular" className="featured-app-arrow" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}