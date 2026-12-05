/** ============================================================================
 *  PROJECTS SECTION — Featured deep-dives + compact list
 *  ============================================================================ */

import { motion } from 'motion/react';
import {
  ArrowUpRight,
  GithubLogo,
} from '@phosphor-icons/react';
import { Icon } from './IconMap';
import { PROJECTS, getFeaturedProjects, getProjectsByTier } from '../data/projects';
import type { Project } from '../types';

const TIER_ICONS: Record<Project['tier'], string> = {
  app: 'monitor',
  infra: 'server',
  data: 'database',
  ai: 'zap',
};

const TIER_LABELS: Record<Project['tier'], string> = {
  app: 'Applications',
  infra: 'Infrastructure',
  data: 'Data & Analytics',
  ai: 'AI & ML',
};

interface Props {
  className?: string;
}

export default function ProjectsSection({ className = '' }: Props) {
  const featuredProjects = getFeaturedProjects();
  const otherProjects = PROJECTS.filter(p => !p.featured);

  return (
    <section id="projects" className={`section projects-section ${className}`} aria-labelledby="projects-heading">
      <div className="container-wide">
        <motion.div className="section-header" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <h2 id="projects-heading" className="section-title">Featured Work</h2>
          <p className="section-subtitle">
            Deep-dives on the systems I've architected, built, and operate. Each card links to live service and source.
          </p>
        </motion.div>

        {/* Featured Projects - Large Cards */}
        <motion.div className="featured-grid" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          {featuredProjects.map((project, i) => (
            <motion.article
              key={project.id}
              className="project-card card-shell featured"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.1, ease: [0.32, 0.72, 0, 1] }}
              whileHover={{ y: -4 }}
            >
              <div className="card-core project-core">
                <div className="project-header">
                  <div className="project-tier-badge">
                    <Icon name={TIER_ICONS[project.tier] as any} size={14} weight="regular" />
                    <span>{TIER_LABELS[project.tier]}</span>
                  </div>
                  <div className="project-links">
                    {project.liveUrl && (
                      <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="project-link" aria-label="Live demo">
                        <ArrowUpRight size={14} weight="regular" />
                      </a>
                    )}
                    {project.repoUrl && (
                      <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="project-link" aria-label="Repository">
                        <GithubLogo size={14} weight="regular" />
                      </a>
                    )}
                  </div>
                </div>

                <h3 className="project-name">{project.name}</h3>
                <p className="project-tagline">{project.tagline}</p>
                <p className="project-desc">{project.description}</p>

                <div className="project-architecture">
                  <h4>Architecture</h4>
                  <p>{project.architectureDescription}</p>
                </div>

                <div className="project-stack">
                  {project.stack.map(tech => (
                    <span key={tech} className="tech-tag">{tech}</span>
                  ))}
                </div>

                <div className="project-metrics">
                  {project.metrics.map((metric, idx) => (
                    <div key={idx} className="metric">
                      <span className="metric-value">{metric.value}</span>
                      <span className="metric-label">{metric.label}</span>
                    </div>
                  ))}
                </div>

                <div className="project-actions">
                  {project.liveUrl && (
                    <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                      <ArrowUpRight size={14} weight="regular" />
                      Live Demo
                    </a>
                  )}
                  {project.repoUrl && (
                    <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                      <GithubLogo size={14} weight="regular" />
                      Repository
                    </a>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>

        {/* Other Projects - Compact Cards by Tier */}
        <motion.div className="other-projects" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '200ms' }}>
          <h3 className="subsection-title">More Projects</h3>
          <div className="tier-tabs" role="tablist" aria-label="Filter by tier">
            {(['app', 'infra', 'data', 'ai'] as Project['tier'][]).map(tier => (
              <button
                key={tier}
                role="tab"
                className="tier-tab"
                aria-selected={false}
              >
                <Icon name={TIER_ICONS[tier] as any} size={14} weight="regular" />
                <span>{TIER_LABELS[tier]}</span>
                <span className="tier-count">{getProjectsByTier(tier).filter(p => !p.featured).length}</span>
              </button>
            ))}
          </div>

          <div className="compact-grid">
            {otherProjects.map((project, i) => (
              <motion.article
                key={project.id}
                className="project-card card-shell compact"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.05, ease: [0.32, 0.72, 0, 1] }}
              >
                <div className="card-core project-core">
                  <div className="project-header">
                    <div className="project-tier-badge">
                      <Icon name={TIER_ICONS[project.tier] as any} size={12} weight="regular" />
                      <span>{TIER_LABELS[project.tier]}</span>
                    </div>
                    <div className="project-links">
                      {project.liveUrl && (
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="project-link" aria-label="Live demo">
                          <ArrowUpRight size={12} weight="regular" />
                        </a>
                      )}
                      {project.repoUrl && (
                        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="project-link" aria-label="Repository">
                          <GithubLogo size={12} weight="regular" />
                        </a>
                      )}
                    </div>
                  </div>

                  <h4 className="project-name">{project.name}</h4>
                  <p className="project-tagline">{project.tagline}</p>

                  <div className="project-metrics compact">
                    {project.metrics.slice(0, 2).map((metric, idx) => (
                      <div key={idx} className="metric">
                        <span className="metric-value">{metric.value}</span>
                        <span className="metric-label">{metric.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="project-actions">
                    {project.liveUrl && (
                      <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                        <ArrowUpRight size={12} weight="regular" />
                        Live
                      </a>
                    )}
                    {project.repoUrl && (
                      <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                        <GithubLogo size={12} weight="regular" />
                        Code
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}