/** ============================================================================
 *  SYSTEM MAP — Flow View Only
 *  Self-contained canvas render: tiers, services, connections and animated particles.
 *  ============================================================================ */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA } from '../data/infrastructure';
import { apiUrl } from '../config/api';
import './SystemMap.css';
import SystemMapFlow from './SystemMapFlow';

// Health polling – state managed by SystemMapFlow
useEffect(() => {
  const fetchHealth = async () => {
    try {
      const res = await fetch(apiUrl('/api/health'));
      if (res.ok) {
        /* health updated by SystemMapFlow */
      }
    } catch {
      /* keep last known health */
    }
  };
  fetchHealth();
  const interval = setInterval(fetchHealth, 30000);
  return () => clearInterval(interval);
}, []);

export default function SystemMap({
  className = '',
  onServiceSelect,
}: {
  className?: string;
  onServiceSelect?: (service: Service, health: HealthStatus | undefined) => void;
}) {
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const handleServiceClick = (service: Service, svcHealth: HealthStatus | undefined) => {
    setSelectedServiceId(service.id);
    onServiceSelect?.(service, svcHealth);
  };

  const selectedService = selectedServiceId ? INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === selectedServiceId) : null;

  return (
    <div className={`system-map-wrapper ${className}`}>
      {/* Flow map — full width, self-contained canvas */}
      <div className="system-map-container">
        <SystemMapFlow
          onServiceClick={handleServiceClick}
        />
      </div>

      {/* Detail drawer */}
      <AnimatePresence>
        {selectedServiceId && selectedService && (
          <div className="system-map__drawer" onClick={() => { setSelectedServiceId(null); }}>
            <div className="system-map__drawer-backdrop" />
            <motion.div
              className="system-map__drawer-panel open"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              <div className="drawer-header">
                <div className="drawer-service-info">
                  <div
                    className="drawer-service-icon"
                    style={{ background: `${selectedService.color}20` }}
                  >
                    <Icon name={selectedService.type as any} size={24} color={selectedService.color} weight="regular" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="drawer-service-name">{selectedService.name}</h3>
                    <div className="drawer-service-meta">
                      <span className="badge" style={{ borderColor: selectedService.color, color: selectedService.color, background: `${selectedService.color}20` }}>
                        {selectedService.type}
                      </span>
                      <span className="badge badge-accent">
                        {selectedService.criticality?.toUpperCase() || 'MEDIUM'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  className="btn-ghost"
                  onClick={() => { setSelectedServiceId(null); }}
                  aria-label="Close"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <div className="drawer-content">
                <div className="drawer-section">
                  <h4>Status</h4>
                  <div className="drawer-status">
                    <span className={selectedService.criticality === 'critical' ? 'status-dot-online' : 'status-dot-unknown'} aria-hidden="true" />
                    <span>{selectedService.criticality || 'Unknown'}</span>
                  </div>
                </div>

                <div className="drawer-section">
                  <h4>Description</h4>
                  <p>{selectedService.desc}</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
