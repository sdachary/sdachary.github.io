/** ============================================================================
 *  FOOTER - Direct links, minimal
 *  ============================================================================ */

import { motion } from 'motion/react';
import { EnvelopeSimple, LinkedinLogo, GithubLogo, ArrowUpRight, Code, Database, Lightning, DesktopTower, Globe } from '@phosphor-icons/react';

interface Props {
  className?: string;
}

export default function Footer({ className = '' }: Props) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`footer ${className}`} role="contentinfo">
      <div className="container-wide">
        <div className="footer-grid">
          {/* Left: Identity */}
          <div className="footer-brand">
            <motion.h3 className="footer-name" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              S Deepak Achary
            </motion.h3>
            <motion.p className="footer-title" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '50ms' }}>
              Senior Data Analyst · AI &amp; Automation
            </motion.p>
            <motion.p className="footer-location" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '100ms' }}>
              Hyderabad, India
            </motion.p>
          </div>

          {/* Center: Direct CTAs */}
          <div className="footer-ctas">
            <motion.div className="footer-cta-group" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <a href="mailto:deepakachary246@gmail.com" className="btn btn-primary footer-btn">
                <EnvelopeSimple size={16} weight="regular" aria-hidden="true" />
                <span>Email</span>
                <ArrowUpRight size={12} weight="regular" className="btn-icon-trail" aria-hidden="true" />
              </a>
              <a href="https://www.linkedin.com/in/sdeepakachary/" target="_blank" rel="noopener noreferrer" className="btn btn-secondary footer-btn">
                <LinkedinLogo size={16} weight="regular" aria-hidden="true" />
                <span>LinkedIn</span>
                <ArrowUpRight size={12} weight="regular" className="btn-icon-trail" aria-hidden="true" />
              </a>
              <a href="https://github.com/sdachary" target="_blank" rel="noopener noreferrer" className="btn btn-secondary footer-btn">
                <GithubLogo size={16} weight="regular" aria-hidden="true" />
                <span>GitHub</span>
                <ArrowUpRight size={12} weight="regular" className="btn-icon-trail" aria-hidden="true" />
              </a>
            </motion.div>
          </div>

          {/* Right: Quick links / stack */}
          <div className="footer-links">
            <motion.div className="footer-link-group" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <h4>Systems I Run</h4>
              <ul>
                <li><Code size={14} weight="regular" aria-hidden="true" /> <a href="/manacitra.html" target="_blank" rel="noopener noreferrer">Manacitra - Live Infra Map</a></li>
                <li><Database size={14} weight="regular" aria-hidden="true" /> <a href="https://sadhan.vayalabs.in" target="_blank" rel="noopener noreferrer">Sadhan - AI Career Platform</a></li>
                <li><Lightning size={14} weight="regular" aria-hidden="true" /> <a href="https://github.com/sdachary/mcp-hub" target="_blank" rel="noopener noreferrer">MCP Hub - 23 Agents</a></li>
                <li><DesktopTower size={14} weight="regular" aria-hidden="true" /> <a href="https://github.com/sdachary/homelab" target="_blank" rel="noopener noreferrer">Homelab - oradb + oradev</a></li>
              </ul>
            </motion.div>

            <motion.div className="footer-link-group" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ transitionDelay: '50ms' }}>
              <h4>Elsewhere</h4>
              <ul>
                <li><Globe size={14} weight="regular" aria-hidden="true" /> <a href="https://sdachary.github.io" target="_blank" rel="noopener noreferrer">Portfolio (this site)</a></li>
                <li><ArrowUpRight size={14} weight="regular" aria-hidden="true" /> <a href="https://vayalabs.in" target="_blank" rel="noopener noreferrer">Vaya Labs</a></li>
                <li><GithubLogo size={14} weight="regular" aria-hidden="true" /> <a href="https://github.com/sdachary" target="_blank" rel="noopener noreferrer">GitHub</a></li>
                <li><LinkedinLogo size={14} weight="regular" aria-hidden="true" /> <a href="https://www.linkedin.com/in/sdeepakachary/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
                <li><ArrowUpRight size={14} weight="regular" aria-hidden="true" /> <a href="https://x.com/sdeepakachary" target="_blank" rel="noopener noreferrer">Twitter/X</a></li>
              </ul>
            </motion.div>
          </div>
        </div>

        {/* Bottom bar */}
        <motion.div className="footer-bottom" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
          <p className="footer-copyright">
            © {currentYear} S Deepak Achary. Built with React, TypeScript, Tailwind v4, Motion. Deployed on GitHub Pages.
          </p>
          <p className="footer-source">
            <a href="https://github.com/sdachary/sdachary.github.io" target="_blank" rel="noopener noreferrer">
              View Source
              <ArrowUpRight size={12} weight="regular" aria-hidden="true" />
            </a>
          </p>
        </motion.div>
      </div>
    </footer>
  );
}