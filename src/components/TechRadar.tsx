/** ============================================================================
 *  TECH RADAR - Hybrid: Radar chart + Categorized chips + GitHub live stats
 *  ============================================================================ */

import { useState, useEffect } from 'react';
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

// Circumference of the GitHub ring's r=24 track — progress = dasharray offset.
const RING_LENGTH = 2 * Math.PI * 24;

// Featured applications — curated, not scraped. Live products first.
const FEATURED_APPS = ['chitragupta', 'sampada', 'vishwakarma', 'sadhan']
  .map(id => PROJECTS.find(p => p.id === id)!)
  .filter(Boolean);

export default function TechRadar({ className = '' }: Props) {
  const [githubStats, setGithubStats] = useState<{ languages: LanguageStat[] } | null>(null);
  const [activeQuadrant, setActiveQuadrant] = useState<string>('languages');
  const activeQuadrantColor = RADAR_QUADRANTS.find(q => q.id === activeQuadrant)?.color ?? RADAR_QUADRANTS[0].color;

  // Fetch GitHub stats (via worker or direct API)
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(apiUrl('/api/github-stats'));
        if (res.ok) {
          const data = await res.json();
          setGithubStats(data);
        }
      } catch {
        // Fallback to static
      }
    };
    fetchStats();
  }, []);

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
          {/* Left: Radar Chart */}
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
                      aria-controls={`radar-panel-${q.id}`}
                      id={`radar-tab-${q.id}`}
                    >
                      <Icon name={q.icon as any} size={14} weight="regular" aria-hidden="true" />
                      <span>{q.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="radar-visualization">
                <RadarChart
                  skills={SKILLS_DATA[activeQuadrant as keyof typeof SKILLS_DATA]}
                  color={activeQuadrantColor}
                />
              </div>

              <div className="radar-skills-list">
                {SKILLS_DATA[activeQuadrant as keyof typeof SKILLS_DATA].map((skill, i) => (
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

              {githubStats && githubStats.languages.length > 0 ? (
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
              ) : (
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

        {/* Categorized Chips - Full Width */}
        <motion.div className="chips-section" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '200ms' }}>
          <h3>All Technologies</h3>
          <div className="chips-grid">
            {Object.entries(SKILLS_DATA).map(([category, skills]) => {
              const quadrant = RADAR_QUADRANTS.find(q => q.id === category);
              return (
                <div key={category} className="chip-category">
                  <div className="chip-category-header">
                    <Icon name={quadrant?.icon as any} size={14} weight="regular" style={{ color: quadrant?.color }} aria-hidden="true" />
                    <h4>{quadrant?.label}</h4>
                  </div>
                  <div className="chip-list">
                    {skills.map(skill => (
                      <span
                        key={skill.name}
                        className="chip"
                        style={{ '--chip-color': quadrant?.color } as React.CSSProperties}
                      >
                        {skill.name}
                        <span className="chip-level" style={{ background: quadrant?.color }}>{skill.level}%</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// Radar Chart Component (SVG-based)
function RadarChart({ skills, color }: { skills: typeof SKILLS_DATA.languages; color: string }) {
  const count = skills.length;
  const radius = 120;
  const center = 150;

  // Generate polygon points for each level
  const polygons = [20, 40, 60, 80, 100].map(level => {
    return skills
      .map((_, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        const r = (level / 100) * radius;
        return `${center + r * Math.cos(angle)} ${center + r * Math.sin(angle)}`;
      })
      .join(' ');
  });

  return (
    // viewBox has a margin on all sides: axis labels sit at radius+28 from a
    // 150,150 centre, so a 0 0 300 300 box clips them at the top and right.
    <svg viewBox="-40 -40 380 380" className="radar-svg" role="img" aria-label="Skill radar chart">
      <defs>
        <radialGradient id="radar-gradient" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Slow-rotating bezel — subtle radar motion, paused for reduced-motion */}
      <g transform={`translate(${center} ${center})`}>
        <circle className="radar-bezel" r={radius + 6} />
        <circle className="radar-bezel radar-bezel-reverse" r={radius + 11} />
      </g>

      {/* Grid circles */}
      {[20, 40, 60, 80, 100].map(level => (
        <circle
          key={level}
          cx={center}
          cy={center}
          r={(level / 100) * radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={0.5}
        />
      ))}

      {/* Axis lines */}
      {skills.map((_, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        return (
          <line
            key={i}
            x1={center}
            y1={center}
            x2={center + radius * Math.cos(angle)}
            y2={center + radius * Math.sin(angle)}
            stroke="var(--color-border)"
            strokeWidth={0.5}
          />
        );
      })}

      {/* Skill labels on axes */}
      {skills.map((skill, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        const labelRadius = radius + 28;
        const x = center + labelRadius * Math.cos(angle);
        const y = center + labelRadius * Math.sin(angle);
        return (
          <text
            key={skill.name}
            x={x}
            y={y}
            textAnchor={angle > -Math.PI / 2 && angle < Math.PI / 2 ? 'start' : 'end'}
            dominantBaseline="middle"
            fill="var(--color-fg-muted)"
            fontFamily="var(--font-mono)"
            fontSize={10}
            transform={`rotate(${angle * 180 / Math.PI + 90} ${x} ${y})`}
          >
            {skill.name}
          </text>
        );
      })}

      {/* Skill polygons */}
      {polygons.map((points, levelIdx) => (
        <polygon
          key={levelIdx}
          points={points}
          fill={levelIdx === 4 ? 'url(#radar-gradient)' : 'none'}
          stroke={levelIdx === 4 ? color : 'var(--color-border)'}
          strokeWidth={levelIdx === 4 ? 2 : 0.5}
          strokeOpacity={levelIdx === 4 ? 1 : 0.3}
          strokeDasharray={levelIdx === 4 ? 'none' : '4 4'}
        />
      ))}

      {/* Current skill values */}
      {skills.map((skill, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        const r = (skill.level / 100) * radius;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        return (
          <g key={skill.name}>
            <circle cx={x} cy={y} r={5} fill={color} stroke="var(--color-bg)" strokeWidth={2} />
            <circle cx={x} cy={y} r={8} fill="none" stroke={color} strokeWidth={1} strokeOpacity={0.3} />
          </g>
        );
      })}
    </svg>
  );
}