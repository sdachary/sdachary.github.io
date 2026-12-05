/** ============================================================================
 *  HERO SECTION — Portfolio Grid Pattern (Hero + System Map)
 *  ============================================================================ */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  EnvelopeSimple,
  LinkedinLogo,
  GithubLogo,
  ArrowUpRight,
  CaretRight,
} from '@phosphor-icons/react';
import { Icon } from './IconMap';
import SystemMap from '../system-map/SystemMap';
import type { Service, HealthStatus } from '../types';

const TYPE_ICONS: Record<string, string> = {
  app: 'monitor',
  database: 'database',
  api: 'gitbranch',
  monitoring: 'server',
  ai: 'zap',
  service: 'terminal',
  dns: 'globe',
  network: 'wifi',
  security: 'shield',
  scm: 'gitbranch',
  saas: 'cloud',
  host: 'harddrive',
};

interface Props {
  className?: string;
}

export default function Hero({ className = '' }: Props) {
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedHealth, setSelectedHealth] = useState<HealthStatus | undefined>();

  const handleServiceSelect = (service: Service, health: HealthStatus | undefined) => {
    setSelectedService(service);
    setSelectedHealth(health);
  };

  return (
    <section id="hero" className={`hero ${className}`} aria-labelledby="hero-headline">
      <div className="hero-bg" aria-hidden="true" />

      <div className="container-wide hero-grid">
        {/* Left: Copy */}
        <div className="hero-copy">
          <motion.p
            className="hero-meta"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
          >
            Senior Data Analyst · AI Architect · Hyderabad
          </motion.p>

          <motion.h1
            id="hero-headline"
            className="hero-headline"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.32, 0.72, 0, 1] }}
          >
            Messy data in.
            <br />
            <span className="hero-headline-em">Decisions out.</span>
          </motion.h1>

          <motion.p
            className="hero-lede"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
          >
            I build and operate 25+ production services across data, AI, and infrastructure.
            Every node in the map below is a real system — live health, real dependencies, actual traffic.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.32, 0.72, 0, 1] }}
          >
            <a href="mailto:deepakachary246@gmail.com" className="btn btn-primary">
              <EnvelopeSimple size={16} weight="regular" />
              Get in Touch
            </a>
            <a href="https://www.linkedin.com/in/sdeepakachary/" target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
              <LinkedinLogo size={16} weight="regular" />
              LinkedIn
            </a>
            <a href="https://github.com/sdachary" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <GithubLogo size={16} weight="regular" />
              GitHub
            </a>
          </motion.div>

          {/* Live status indicator */}
          <motion.div
            className="hero-live-status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <span className="status-dot status-dot-online" />
            <span className="hero-live-text">Live infrastructure — 25 services, 6 tiers, 5-min health checks</span>
            <a href="/manacitra.html" target="_blank" rel="noopener noreferrer" className="hero-live-link">
              Explore full map <ArrowUpRight size={12} weight="regular" />
            </a>
          </motion.div>
        </div>

        {/* Right: System Map */}
        <motion.div
          className="hero-map"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.32, 0.72, 0, 1] }}
        >
          <SystemMap
            compact={true}
            onServiceSelect={handleServiceSelect}
          />

          {/* Selected service inline preview (mobile) */}
          <AnimatePresence>
            {selectedService && (
              <motion.div
                className="hero-service-preview"
                initial={{ opacity: 0, y: 20, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -20, height: 0 }}
                transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              >
                <div className="preview-header">
                  <div className="preview-service-info">
                    <div className="preview-service-icon" style={{ background: `${selectedService.color}20` }}>
                      <Icon name={TYPE_ICONS[selectedService.type] as any} size={20} color={selectedService.color} weight="regular" />
                    </div>
                    <div>
                      <h4>{selectedService.name}</h4>
                      <div className="preview-meta">
                        <span className="badge" style={{ borderColor: selectedService.color, color: selectedService.color, background: `${selectedService.color}20` }}>
                          {selectedService.type}
                        </span>
                        <span className={`status-dot ${selectedHealth?.online ? 'status-dot-online' : selectedHealth?.online === false ? 'status-dot-offline' : 'status-dot-unknown'}`} />
                        <span>{selectedHealth?.online ? 'Online' : selectedHealth?.online === false ? 'Offline' : 'Unknown'}</span>
                      </div>
                    </div>
                  </div>
                  <button className="btn-ghost" onClick={() => { setSelectedService(null); setSelectedHealth(undefined); }}>
                    <CaretRight size={18} weight="bold" style={{ transform: 'rotate(90deg)' }} />
                  </button>
                </div>
                <p className="preview-desc">{selectedService.desc}</p>
                {selectedService.url && (
                  <a href={selectedService.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                    <ArrowUpRight size={12} weight="regular" />
                    View Live
                  </a>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}