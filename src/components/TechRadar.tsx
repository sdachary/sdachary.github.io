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
import type { LanguageStat, RepoStat } from '../types';

// --- Radar chart data ---
const RADAR_QUADRANTS = [
  { id: 'languages', label: 'Languages', icon: 'code', color: '#2563eb' },
  { id: 'infra', label: 'Infra & Data', icon: 'database', color: '#22c55e' },
  { id: 'ai', label: 'AI & ML', icon: 'zap', color: '#f59e0b' },
  { id: 'tools', label: 'Tools & Ops', icon: 'terminal', color: '#a855f7' },
];

const SKILLS_DATA = {
  languages: [
    { name: 'TypeScript', level: 95, years: 5, icon: 'code' },
    { name: 'Python', level: 90, years: 6, icon: 'code' },
    { name: 'SQL', level: 90, years: 7, icon: 'database' },
    { name: 'Rust', level: 60, years: 1, icon: 'code' },
    { name: 'Go', level: 65, years: 2, icon: 'code' },
    { name: 'Java', level: 75, years: 3, icon: 'code' },
  ],
  infra: [
    { name: 'PostgreSQL', level: 90, years: 6, icon: 'database' },
    { name: 'Cloudflare', level: 85, years: 3, icon: 'globe' },
    { name: 'Docker', level: 88, years: 5, icon: 'server' },
    { name: 'Kubernetes', level: 70, years: 3, icon: 'server' },
    { name: 'Redis', level: 85, years: 4, icon: 'database' },
    { name: 'Tailscale', level: 80, years: 2, icon: 'shield' },
    { name: 'Linux/Ubuntu', level: 88, years: 8, icon: 'terminal' },
  ],
  ai: [
    { name: 'RAG Pipelines', level: 85, years: 2, icon: 'zap' },
    { name: 'Vector DBs (pgvector)', level: 80, years: 2, icon: 'database' },
    { name: 'MCP / Agents', level: 88, years: 1, icon: 'zap' },
    { name: 'LLM Fine-tuning', level: 60, years: 1, icon: 'zap' },
    { name: 'Prompt Engineering', level: 85, years: 2, icon: 'zap' },
  ],
  tools: [
    { name: 'GitHub Actions', level: 90, years: 4, icon: 'gitbranch' },
    { name: 'Terraform', level: 75, years: 3, icon: 'terminal' },
    { name: 'Observability (Gatus/Prometheus)', level: 80, years: 3, icon: 'server' },
    { name: 'CI/CD Design', level: 85, years: 4, icon: 'gitbranch' },
    { name: 'System Design', level: 90, years: 6, icon: 'globe' },
  ],
};

interface Props {
  className?: string;
}

import { apiUrl } from '../config/api';

export default function TechRadar({ className = '' }: Props) {
  const [githubStats, setGithubStats] = useState<{ languages: LanguageStat[]; topRepos: RepoStat[] } | null>(null);
  const [activeQuadrant, setActiveQuadrant] = useState<string>('languages');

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
          <h2 id="tech-radar-heading" className="section-title">Technical Radar</h2>
          <p className="section-subtitle">
            23 languages, 7 infra tools, 5 AI skills, 5 ops tools. Live GitHub data below.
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
                  color={RADAR_QUADRANTS.find(q => q.id === activeQuadrant)?.color || '#22c55e'}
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
                          '--color': RADAR_QUADRANTS.find(q => q.id === activeQuadrant)?.color || '#22c55e',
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
                  <h3>GitHub Live</h3>
                  <p className="github-handle">@sdachary</p>
                </div>
                <a href="https://github.com/sdachary" target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                  <ArrowUpRight size={12} weight="regular" />
                  View Profile
                </a>
              </div>

              {githubStats ? (
                <>
                  <div className="github-languages">
                    <h4>Top Languages</h4>
                    <div className="github-lang-list">
                      {githubStats.languages.slice(0, 8).map((lang, i) => (
                        <motion.div key={lang.language} className="github-lang-row" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.06 }}>
                          <span className="github-lang-color" style={{ background: lang.color }} />
                          <span className="github-lang-name">{lang.language}</span>
                          <span className="github-lang-pct">{lang.percentage.toFixed(1)}%</span>
                          <div className="github-lang-bar">
                            <div style={{ width: `${lang.percentage}%`, background: lang.color }} />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <div className="github-repos">
                    <h4>Pinned Repositories</h4>
                    <div className="github-repo-list">
                      {githubStats.topRepos.slice(0, 4).map((repo, i) => (
                        <motion.a
                          key={repo.name}
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="github-repo-card"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: i * 0.06 }}
                        >
                          <div className="github-repo-info">
                            <h5>{repo.name}</h5>
                            <p>{repo.description || 'No description'}</p>
                          </div>
                          <div className="github-repo-meta">
                            <span><GithubLogo size={12} weight="regular" /> {repo.stars}</span>
                            <span>{repo.primaryLanguage}</span>
                          </div>
                        </motion.a>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="github-loading">
                  <div className="github-skeleton" />
                  <div className="github-skeleton" />
                  <div className="github-skeleton" />
                  <div className="github-skeleton" />
                </div>
              )}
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
    <svg viewBox="0 0 300 300" className="radar-svg" role="img" aria-label="Skill radar chart">
      <defs>
        <radialGradient id="radar-gradient" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>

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