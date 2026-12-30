/** ============================================================================
 *  SYSTEM MAP — Main Component
 *  Two-view system: Flow (default), Graph
 *  Lazy-loads the Graph view only
 *  ============================================================================ */

import { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ArrowUpRight,
  GithubLogo,
} from '@phosphor-icons/react';
import { Icon } from '../components/IconMap';
import type { Service, HealthStatus } from '../types';
import { INFRASTRUCTURE_DATA } from '../data/infrastructure';
import SystemMapFlow from './SystemMapFlow';
import { computeFlowLayout } from './flow-layout';
import { apiUrl } from '../config/api';
import { normalizeHealth } from './health';
import { SERVICE_TYPE_ICONS } from './service-icons';
import './SystemMap.css';

// --- Lazy load the heavier view ---
const SystemMapGraph = lazy(() => import('./SystemMapGraph').then(m => ({ default: m.default })));

type ViewMode = 'flow' | 'graph';

interface Props {
  className?: string;
  initialView?: ViewMode;
  onServiceSelect?: (service: Service, health: HealthStatus | undefined) => void;
}

export default function SystemMap({
  className = '',
  initialView = 'flow',
  onServiceSelect,
}: Props) {
  const [view, setView] = useState<ViewMode>(initialView);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [hoveredServiceId, setHoveredServiceId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [health, setHealth] = useState<Record<string, HealthStatus>>(INFRASTRUCTURE_DATA.health);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(0);

  // One stage for both views: the card keeps the same height when the reader
  // switches Flow <-> Graph, so the page under it never shifts.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      setStageWidth(prev => (Math.abs(prev - w) < 1 ? prev : w));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Height the Flow diagram needs at this width. The stage never shrinks
  // below it, so the Graph view cannot squeeze the card either.
  // Add space for controls (~62px) and legend (~58px) which sit below the canvas,
  // plus extra margin so the bottom tier's pills aren't flush with the edge.
  const flowLayout = useMemo(
    () =>
      stageWidth
        ? computeFlowLayout(INFRASTRUCTURE_DATA.zones, { width: stageWidth, height: 0 })
        : null,
    [stageWidth]
  );
  const stageHeight = flowLayout ? flowLayout.contentHeight + 180 : 0;
  const canvasHeight = flowLayout ? flowLayout.contentHeight : 0;
  // Cache the box dimensions for Flow view to use on remount
  const cachedBox = useMemo(
    () =>
      stageWidth && flowLayout
        ? { width: stageWidth, height: flowLayout.contentHeight }
        : { width: 0, height: 0 },
    [stageWidth, flowLayout]
  );

  // Health polling
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          setHealth(prev => normalizeHealth(data, prev));
        }
      } catch {
        // Use static
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedServiceId(null);
  };

  // While the drawer is open: focus it, keep Tab inside it, close on Escape,
  // and hand focus back to whatever opened it.
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!drawerOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>('button, a[href]');
      const first = items[0];
      const last = items[items.length - 1];
      // Clicking plain text in the panel moves focus to <body>; pull it back.
      if (!panelRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      opener?.focus();
    };
  }, [drawerOpen]);

  const handleServiceClick = (service: Service, svcHealth: HealthStatus | undefined) => {
    setSelectedServiceId(service.id);
    setDrawerOpen(true);
    onServiceSelect?.(service, svcHealth);
  };

  const handleHover = (serviceId: string | null) => {
    setHoveredServiceId(serviceId);
  };

  const currentView = view === 'graph' ? (
    <Suspense fallback={<div className="system-map__loading">Loading topology…</div>}>
      <SystemMapGraph
        onServiceClick={handleServiceClick}
        selectedServiceId={selectedServiceId}
        hoveredServiceId={hoveredServiceId}
        onHover={handleHover}
      />
    </Suspense>
  ) : (
    <SystemMapFlow
      onServiceClick={handleServiceClick}
      canvasHeight={canvasHeight}
      initialBox={cachedBox}
    />
  );

  // View tabs
  const VIEWS: Array<{ id: ViewMode; label: string; icon: string }> = [
    { id: 'flow', label: 'Flow', icon: 'zap' },
    { id: 'graph', label: 'Graph', icon: 'gitbranch' },
  ];

  // Selected service detail
  const selectedService = selectedServiceId ? INFRASTRUCTURE_DATA.zones.flatMap(z => z.services).find(s => s.id === selectedServiceId) : null;
  const selectedHealth = selectedServiceId ? health[selectedServiceId] : null;

  return (
    <div className={`system-map-wrapper ${className}`}>
      {/* Main map */}
      <div
        ref={stageRef}
        id={`view-panel-${view}`}
        role="tabpanel"
        aria-labelledby={`view-tab-${view}`}
        className="system-map-container"
        style={stageHeight ? { height: `${stageHeight}px` } : undefined}
      >
        <AnimatePresence mode="wait">
          {currentView}
        </AnimatePresence>
      </div>

      {/* View tabs — in the footer strip, clear of the canvas */}
      <div className="system-map-footer">
        <div className="view-tabs" role="tablist" aria-label="Map view">
          {VIEWS.map(({ id, label, icon }) => (
            <button
              key={id}
              className={`view-tab ${view === id ? 'active' : ''}`}
              onClick={e => { e.preventDefault(); setView(id); setSelectedServiceId(null); setDrawerOpen(false); }}
              role="tab"
              aria-selected={view === id}
              aria-controls={view === id ? `view-panel-${id}` : undefined}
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
          <div className="system-map__drawer">
            <div className="system-map__drawer-backdrop" onClick={closeDrawer} />
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="drawer-service-name"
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
                    <Icon name={SERVICE_TYPE_ICONS[selectedService.type] ?? 'server'} size={24} color={selectedService.color} weight="regular" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 id="drawer-service-name" className="drawer-service-name">{selectedService.name}</h3>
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
                  onClick={closeDrawer}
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
