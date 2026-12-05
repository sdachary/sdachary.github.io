/** ============================================================================
 *  SYSTEM MAP — Main Component
 *  Three-view system: Architecture (default), Graph, Flow
 *  Lazy-loads Graph and Flow views
 *  ============================================================================ */

import { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ArrowUpRight,
  GithubLogo,
} from '@phosphor-icons/react';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA } from '../data/infrastructure';
import SystemMapArchitecture from './SystemMapArchitecture';
import { apiUrl } from '../config/api';
import './SystemMap.css';

// --- Lazy load heavy views ---
const SystemMapGraph = lazy(() => import('./SystemMapGraph').then(m => ({ default: m.default })));
const SystemMapFlow = lazy(() => import('./SystemMapFlow').then(m => ({ default: m.default })));

type ViewMode = 'architecture' | 'graph' | 'flow';

interface Props {
  className?: string;
  initialView?: ViewMode;
  compact?: boolean;
  onServiceSelect?: (service: Service, health: HealthStatus | undefined) => void;
}

export default function SystemMap({
  className = '',
  initialView = 'architecture',
  compact = false,
  onServiceSelect,
}: Props) {
  const [view, setView] = useState<ViewMode>(initialView);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [hoveredServiceId, setHoveredServiceId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [health, setHealth] = useState<Record<string, HealthStatus>>(INFRASTRUCTURE_DATA.health);
  const architectureRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [servicePositions, setServicePositions] = useState<Map<string, { x: number; y: number }>>(new Map());

  // Health polling
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          setHealth(data);
        }
      } catch {
        // Use static
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  // Capture architecture layout for Flow view
  useEffect(() => {
    const updatePositions = () => {
      if (!architectureRef.current) return;
      const svg = architectureRef.current.querySelector('svg');
      if (!svg) return;

      const rect = svg.getBoundingClientRect();
      setDimensions({ width: rect.width, height: rect.height });

      // Extract service positions from SVG (they're in the same coordinate space)
      const positions = new Map<string, { x: number; y: number }>();
      const serviceGroups = svg.querySelectorAll('.system-map__service');
      serviceGroups.forEach(group => {
        const transform = group.getAttribute('transform');
        if (transform) {
          const match = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
          if (match) {
            const x = parseFloat(match[1]);
            const y = parseFloat(match[2]);
            // Find service ID from child elements or data attribute
            const serviceId = group.getAttribute('data-service-id');
            if (serviceId) {
              positions.set(serviceId, { x: x + 80, y: y + 20 }); // Center of pill
            }
          }
        }
      });
      setServicePositions(positions);
    };

    // Wait for render
    const observer = new MutationObserver(updatePositions);
    if (architectureRef.current) {
      observer.observe(architectureRef.current, { childList: true, subtree: true });
    }
    setTimeout(updatePositions, 100);

    return () => observer.disconnect();
  }, []);

  const handleServiceClick = (service: Service, svcHealth: HealthStatus | undefined) => {
    setSelectedServiceId(service.id);
    setDrawerOpen(true);
    onServiceSelect?.(service, svcHealth);
  };

  const handleHover = (serviceId: string | null) => {
    setHoveredServiceId(serviceId);
  };

  const currentView = view === 'architecture' ? (
    <SystemMapArchitecture
      onServiceClick={handleServiceClick}
      selectedServiceId={selectedServiceId}
      hoveredServiceId={hoveredServiceId}
      onHover={handleHover}
      viewMode={compact ? 'compact' : 'full'}
    />
  ) : view === 'graph' ? (
    <Suspense fallback={<div className="system-map__loading">Loading topology…</div>}>
      <SystemMapGraph
        onServiceClick={handleServiceClick}
        selectedServiceId={selectedServiceId}
        hoveredServiceId={hoveredServiceId}
        onHover={handleHover}
      />
    </Suspense>
  ) : (
    <Suspense fallback={<div className="system-map__loading">Loading flows…</div>}>
      <SystemMapFlow
        servicePositions={servicePositions}
        dimensions={dimensions}
      />
    </Suspense>
  );

  // View tabs
  const VIEWS: Array<{ id: ViewMode; label: string; icon: string }> = [
    { id: 'architecture', label: 'Architecture', icon: 'stack' },
    { id: 'graph', label: 'Graph', icon: 'gitbranch' },
    { id: 'flow', label: 'Flow', icon: 'zap' },
  ];

  // Selected service detail
  const selectedService = selectedServiceId ? INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === selectedServiceId) : null;
  const selectedHealth = selectedServiceId ? health[selectedServiceId] : null;

  return (
    <div className={`system-map-wrapper ${className}`}>
      {/* Main map */}
      <div className="system-map-container">
        <AnimatePresence mode="wait">
          {currentView}
        </AnimatePresence>

        {/* View tabs */}
        <div className="view-tabs" role="tablist">
          {VIEWS.map(({ id, label, icon }) => (
            <button
              key={id}
              className={`view-tab ${view === id ? 'active' : ''}`}
              onClick={() => { setView(id); setSelectedServiceId(null); setDrawerOpen(false); }}
              role="tab"
              aria-selected={view === id}
              aria-controls={`view-panel-${id}`}
              id={`view-tab-${id}`}
            >
              <Icon name={icon as any} size={12} weight="regular" style={{ marginRight: 6 }} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Detail drawer */}
      <AnimatePresence>
        {drawerOpen && selectedService && (
          <div className="system-map__drawer" onClick={() => { setDrawerOpen(false); setSelectedServiceId(null); }}>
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
                  onClick={() => { setDrawerOpen(false); setSelectedServiceId(null); }}
                  aria-label="Close"
                >
                  <X size={20} weight="bold" />
                </button>
              </div>

              <div className="drawer-content">
                <div className="drawer-section">
                  <h4>Status</h4>
                  <div className="drawer-status">
                    <span className={`status-dot ${selectedHealth?.online ? 'status-dot-online' : selectedHealth?.online === false ? 'status-dot-offline' : 'status-dot-unknown'}`} aria-hidden="true" />
                    <span>{selectedHealth?.online ? 'Online' : selectedHealth?.online === false ? 'Offline' : 'Unknown'}</span>
                    {selectedHealth?.checked_at && (
                      <span className="drawer-timestamp">Last checked: {new Date(selectedHealth.checked_at).toLocaleString()}</span>
                    )}
                    {selectedHealth?.latency_ms && (
                      <span className="drawer-timestamp">Latency: {selectedHealth.latency_ms}ms</span>
                    )}
                  </div>
                </div>

                <div className="drawer-section">
                  <h4>Description</h4>
                  <p>{selectedService.desc}</p>
                </div>

                {selectedService.meta && (
                  <div className="drawer-section">
                    <h4>Metadata</h4>
                    <dl className="drawer-meta">
                      {Object.entries(selectedService.meta).map(([key, value]) => (
                        <div key={key} className="drawer-meta-row">
                          <dt>{key}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                <div className="drawer-section">
                  <h4>Connections</h4>
                  <div className="drawer-connections">
                    {INFRASTRUCTURE_DATA.connections
                      .filter(c => c.from === selectedService.id || c.to === selectedService.id)
                      .map(conn => {
                        const otherId = conn.from === selectedService.id ? conn.to : conn.from;
                        const other = INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === otherId);
                        const otherHealth = health[otherId];
                        return other ? (
                          <div key={`${conn.from}-${conn.to}`} className="drawer-connection">
                            <span className="drawer-connection-label">{conn.label}</span>
                            <span className="drawer-connection-target">
                              <span className={`status-dot ${otherHealth?.online ? 'status-dot-online' : otherHealth?.online === false ? 'status-dot-offline' : 'status-dot-unknown'}`} aria-hidden="true" />
                              {other.name}
                            </span>
                          </div>
                        ) : null;
                      })}
                  </div>
                </div>

                {(selectedService.url || selectedService.repoUrl) && (
                  <div className="drawer-section drawer-actions">
                    {selectedService.url && (
                      <a href={selectedService.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                        <ArrowUpRight size={14} weight="regular" />
                        Live Service
                      </a>
                    )}
                    {selectedService.repoUrl && (
                      <a href={selectedService.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                        <GithubLogo size={14} weight="regular" />
                        Repository
                      </a>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}