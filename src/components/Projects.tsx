/** ============================================================================
 *  PROJECTS SECTION - Portfolio Grid Pattern (Masonry)
 *  Hero (Name/Role) → Project Grid (Masonry) → About/Philosophy → Contact
 *  ============================================================================ */

import { motion } from 'motion/react';
import {
  ArrowUpRight,
  GithubLogo,
} from '@phosphor-icons/react';
import { Icon } from './IconMap';
import { PROJECTS, getFeaturedProjects } from '../data/projects';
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
  const allProjects = [...featuredProjects, ...otherProjects];

  return (
    <section id="projects" className={`section projects-section ${className}`} aria-labelledby="projects-heading">
      <div className="container-wide">
        <motion.div className="section-header" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="section-kicker">02 — Selected Work</span>
          <h2 id="projects-heading" className="section-title">Things I've shipped</h2>
          <p className="section-subtitle">
            Chitragupta, Sampada, Vishwakarma and friends — shipped and running in production.
          </p>
        </motion.div>

        {/* Featured Projects - Masonry Grid */}
        <motion.div className="masonry-grid" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          {allProjects.map((project, i) => (
            <motion.article
              key={project.id}
              className={`project-card card-shell ${project.featured ? 'featured' : ''}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: [0.32, 0.72, 0, 1] }}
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

                {project.featured && (
                  <>
                    <div className="project-architecture">
                      <h4>Architecture</h4>
                      <p>{project.architectureDescription}</p>
                    </div>

                    <div className="project-stack">
                      {project.stack.map(tech => (
                        <span key={tech} className="tech-tag">{tech}</span>
                      ))}
                    </div>

                    {project.metrics && project.metrics.length > 0 && (
                      <div className="project-metrics">
                        {project.metrics.map((metric, idx) => (
                          <div key={idx} className="metric">
                            <span className="metric-value">{metric.value}</span>
                            <span className="metric-label">{metric.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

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
      </div>
    </section>
  );
}