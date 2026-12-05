/** ============================================================================
 *  EXPERIENCE SECTION - Minimal, credible, scannable
 *  ============================================================================ */

import { motion } from 'motion/react';
import { GraduationCap, MapPin, Calendar, Code, Certificate } from '@phosphor-icons/react';
import { EXPERIENCE, EDUCATION, CERTIFICATIONS, PERSONAL_LINE } from '../data/experience';

interface Props {
  className?: string;
}

export default function ExperienceSection({ className = '' }: Props) {
  return (
    <section id="experience" className={`section experience-section ${className}`} aria-labelledby="experience-heading">
      <div className="container-normal">
        <motion.div className="section-header" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="section-kicker">03 — Trajectory</span>
          <h2 id="experience-heading" className="section-title">Where I've worked</h2>
          <p className="section-subtitle">
            Six years from HR operations to banking data platforms — and a parallel second life shipping software.
          </p>
        </motion.div>

        {/* Timeline */}
        <motion.div className="timeline" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          {EXPERIENCE.map((exp, i) => (
            <motion.article
              key={exp.role}
              className="timeline-item"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: [0.32, 0.72, 0, 1] }}
            >
              <div className="timeline-marker" aria-hidden="true">
                <div className="timeline-dot" />
                <div className="timeline-line" />
              </div>

              <div className="timeline-content card-shell">
                <div className="card-core timeline-core">
                  <div className="timeline-header">
                    <div className="timeline-role">
                      <h3>{exp.role}</h3>
                      <p className="timeline-company">{exp.company}</p>
                    </div>
                    <div className="timeline-meta">
                      <span className="timeline-period">
                        <Calendar size={14} weight="regular" />
                        {exp.period}
                      </span>
                      <span className="timeline-location">
                        <MapPin size={14} weight="regular" />
                        {exp.location}
                      </span>
                    </div>
                  </div>

                  <div className="timeline-highlights">
                    {exp.highlights.map((highlight, idx) => (
                      <motion.div key={idx} className="timeline-highlight" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.06 }}>
                        <span className="highlight-bullet" aria-hidden="true">•</span>
                        <p>{highlight}</p>
                      </motion.div>
                    ))}
                  </div>

                  {exp.metrics && exp.metrics.length > 0 && (
                    <div className="timeline-metrics">
                      {exp.metrics.map((metric, idx) => (
                        <motion.div key={idx} className="timeline-metric" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.06 }}>
                          <Code size={14} weight="regular" className="metric-icon" aria-hidden="true" />
                          <span>{metric}</span>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  <div className="timeline-stack">
                    {exp.stack.map(tech => (
                      <span key={tech} className="tech-tag">{tech}</span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.article>
          ))}

          {/* Education — both degrees, same university */}
          {EDUCATION.map((edu) => (
            <motion.article
              key={edu.degree}
              className="timeline-item education"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
            >
              <div className="timeline-marker" aria-hidden="true">
                <div className="timeline-dot education-dot">
                  <GraduationCap size={12} weight="regular" aria-hidden="true" />
                </div>
                <div className="timeline-line" />
              </div>

              <div className="timeline-content card-shell">
                <div className="card-core timeline-core">
                  <div className="timeline-header">
                    <div className="timeline-role">
                      <h3>{edu.degree}</h3>
                      <p className="timeline-company">{edu.institution}</p>
                    </div>
                    <div className="timeline-meta">
                      <span className="timeline-period">
                        <Calendar size={14} weight="regular" />
                        {edu.year}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}

          {/* Certifications */}
          <motion.div
            className="timeline-credentials"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <Certificate size={14} weight="regular" aria-hidden="true" />
            <span>{CERTIFICATIONS.join('  ·  ')}</span>
          </motion.div>

          {/* End marker */}
          <div className="timeline-end-marker">
            <div className="timeline-dot end-dot" />
          </div>
        </motion.div>

        {/* Personal line */}
        <motion.p className="personal-line" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '300ms' }}>
          {PERSONAL_LINE}
        </motion.p>
      </div>
    </section>
  );
}