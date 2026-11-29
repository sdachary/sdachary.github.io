import { useEffect, useState } from 'react'
import { motion, type Variants } from 'motion/react'
import type { Project } from '../data/types'
import { ExternalLink } from 'lucide-react'

const ease = [0.32, 0.72, 0, 1] as const

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
}

const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
}

const isLive = (p: Project) => p.status_key === 'live' || p.status_key === 'open-source'

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'projects.json')
      .then(r => r.ok ? r.json() : [])
      .then(d => { setProjects(d); setLoading(false) })
      .catch(() => { setError(true); setLoading(false) })
  }, [])

  if (loading) return (
    <section id="projects" className="section section-alt">
      <div className="sec-head"><h2 className="sec-title">Projects</h2><span className="sec-note">Loading</span></div>
      <div className="proj-list">
        {[1, 2, 3].map(i => <div key={i} className="proj-row proj-row-skeleton" />)}
      </div>
    </section>
  )

  if (error) return (
    <section id="projects" className="section section-alt">
      <div className="sec-head"><h2 className="sec-title">Projects</h2><span className="sec-note">Unavailable</span></div>
      <p className="activity-empty">Failed to load projects.</p>
    </section>
  )

  if (projects.length === 0) return null

  // Live work first, then the rest: a reader wants to see what runs today
  // before what is still on the bench.
  const sorted = [...projects]
    .filter(p => p.slug !== 'manacitra')
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || a.name.localeCompare(b.name))
  const liveCount = sorted.filter(isLive).length

  return (
    <section id="projects" className="section section-alt">
      <div className="sec-head">
        <h2 className="sec-title">Projects</h2>
        <span className="sec-note">{sorted.length} shipped, {liveCount} live</span>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
        className="proj-list"
      >
        {sorted.map((p, i) => {
          const href = p.live_url || p.github_url
          return (
            <motion.article key={p.slug || i} variants={item} className="proj-row">
              <div className="proj-main">
                <h3 className="proj-name">
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer" className="proj-link">
                      {p.name}
                      <ExternalLink className="proj-arrow" aria-hidden="true" size={13} strokeWidth={1.5} />
                    </a>
                  ) : p.name}
                </h3>
                <p className="proj-desc">{p.description}</p>
              </div>
              <div className={`proj-status status-${p.status_key || 'local'}`}>{p.status}</div>
            </motion.article>
          )
        })}
      </motion.div>
    </section>
  )
}
