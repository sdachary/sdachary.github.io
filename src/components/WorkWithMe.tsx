import { motion } from 'motion/react'
import type { WorkTrack } from '../data/types'

const tracks: WorkTrack[] = [
  {
    role: 'Hire Me',
    subtitle: 'Senior Data Analyst',
    target: 'Employers',
    desc: '6+ years in banking analytics. Python, SQL, BigQuery, Power BI, Looker. Cut a 300-400 view Tableau migration with auto-generated models, ship ~4,000 governed PDF reports monthly, and run local LLMs over MCP for PII-safe reporting.',
    cta: 'View Resume →',
    href: '#contact',
    accent: 'var(--accent)',
  },
  {
    role: 'Commission Me',
    subtitle: 'AI Architect & Full-Stack Builder',
    target: 'Clients',
    desc: 'Need a SaaS prototype? An AI agent? A custom dashboard? I design, build, and deploy production-grade systems solo. No agency overhead. Just clean architecture and fast delivery.',
    cta: 'Start a Project →',
    href: '#contact',
    accent: 'var(--accent2)',
  },
]

const ease = [0.32, 0.72, 0, 1] as const

function Card({ data, side, accent }: { data: WorkTrack; side: 'left' | 'right'; accent: string }) {
  // Tint the border from the track's own accent so both cards stay inside the
  // warm palette (the old values were leftover cool-blue + dark-theme gold).
  const borderColor = `color-mix(in srgb, ${accent} 25%, transparent)`
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, delay: side === 'left' ? 0 : 0.2, ease }}
    >
      <div className="dual-badge" style={{ color: accent, borderColor }}>
        For {data.target}
      </div>
      <h2 className="dual-title">{data.role}</h2>
      <div className="card-period dual-subtitle" style={{ color: accent }}>
        {data.subtitle}
      </div>
      <p className="card-desc dual-desc">
        {data.desc}
      </p>
      <a href={data.href} className="project-link" style={{ borderColor, color: accent }}>
        {data.cta}
      </a>
    </motion.div>
  )
}

export default function WorkWithMe() {
  return (
    <section id="work" className="section section-alt section-divider-both">
      <div className="sec-head">
        <span className="sec-num">07</span>
        <h2 className="sec-title">Work with me</h2>
        <span className="sec-note">Two ways in</span>
      </div>

      <div className="dual-grid">
        <Card data={tracks[0]} side="left" accent="var(--accent)" />
        <div className="dual-vr" />
        <Card data={tracks[1]} side="right" accent="var(--accent2)" />
      </div>
    </section>
  )
}
