import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildWorld, DESK, FACE_Y, PITCH_X, PANEL, STRIP, CORD_R } from '../figure/world.mjs';
import { logoFor } from '../logos';
import { glyphFor, GLYPH_PATHS, tint } from '../ui/ServiceIcon';
import type { ManacitraData } from '../types';

export interface ModelApi {
  focus(svcId: string | null): void;
  toggleJacks(svcId: string): void;
  toggleAllJacks(show: boolean): void;
  paint(sel: string | null, hov: string | null): void;
}

interface Props {
  data: ManacitraData | null;
  health: { [id: string]: { online: boolean } | undefined };
  selected: string | null;
  hovered: string | null;
  theme: 'dark' | 'light';
  transparent?: boolean;
  ambient?: boolean;
  compact?: boolean;
  lowQuality?: boolean;
  interactive?: boolean;
  onSelect?: (svcId: string | null) => void;
  onHover?: (svcId: string | null, x?: number, y?: number) => void;
  onReady?: (api: ModelApi) => void;
}

const PALETTE = {
  dark: {
    page: 0x0b0b0b,
    desk: 0x171717,
    board: 0x0d0d0d,
    boardEdge: 0x1a1a1a,
    trace: 0x1a3a2a,
    traceLit: 0x00ff88,
    via: 0x2a5a3a,
    solder: 0x3a3a2a,
    panel: 0x1f1f1f,
    trim: 0x2c2c2c,
    ring: 0x6a6a6a,
    plug: 0x8a8a8a,
    cord: 0x3f3f3f,
    hole: 0x080808,
    lamp: 0xffb454,
    off: 0x1a1a1a,
    cordLit: 0xff8c1a,
    focus: 0x6b9bff,
    screw: 0x444444,
    jackBody: 0x2a2a2a,
    jackOpen: 0x1a1a1a,
  },
  light: {
    page: 0xececea,
    desk: 0xd6d6d3,
    board: 0x8f7a4a,
    boardEdge: 0x7a6a3a,
    trace: 0x2a4a2a,
    traceLit: 0x00aa55,
    via: 0x3a5a3a,
    solder: 0xaaa89a,
    panel: 0xf2f2f0,
    trim: 0xdad6d0,
    ring: 0xa4a4a8,
    plug: 0x8f8f94,
    cord: 0x8a8a8f,
    hole: 0x1d1d1d,
    lamp: 0xc26a00,
    off: 0xc9c9cc,
    cordLit: 0xc26a00,
    focus: 0x2f6ad0,
    screw: 0xb0b0b4,
    jackBody: 0xaaa89a,
    jackOpen: 0x8a887a,
  },
} as const;

const PPU = 8;
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const RING_R = 3.1;
const LAMP_TOP = 13.4;
const INK = {
  dark: { name: '#a3a3a3', mark: '#7a7a7a' },
  light: { name: '#1d1d1d', mark: '#5f5f63' },
} as const;

interface PrintStation {
  svc: { id: string; name: string; type: string; logo?: string };
  cx: number; zc: number; row?: number; place?: string;
}

const labelFloor = (st: PrintStation, rows: number[]) =>
  st.row === 0 ? STRIP.zc + 3.5 : rows[(st.row as number) - 1] + LAMP_TOP + 1;

export function fitLabel(
  band: number, avail: number, measure: (fs: number) => number,
): { mw: number; fs: number; tw: number } {
  let mw = Math.min(6.4, band * 0.6);
  let fs = Math.min(4.2, band * 0.48);
  const room = () => avail - mw * PPU - 2.5 * PPU;
  let tw = measure(fs);
  while (tw > room() && fs > 1.7) { fs -= 0.2; tw = measure(fs); }
  fs = Math.max(1.7, fs);
  tw = measure(fs);
  while (tw > room() && mw > 2.6) mw -= 0.3;
  return { mw, fs, tw };
}

function drawFace(face: { x0: number; z0: number; w: number; h: number; stations: PrintStation[] }, dark: boolean) {
  const c = document.createElement('canvas');
  c.width = Math.round(face.w * PPU);
  c.height = Math.round(face.h * PPU);
  const g = c.getContext('2d')!;
  const ink = INK[dark ? 'dark' : 'light'];
  const font = (px: number) => `500 ${px}px ${SANS}`;
  const X = (x: number) => (x - face.x0) * PPU;
  const Y = (z: number) => (face.z0 + face.h - z) * PPU;
  const rows = [...new Set(face.stations.map((s) => s.zc))].sort((a, b) => a - b);

  for (const st of face.stations) {
    const top = st.zc - RING_R - 1;
    const band = Math.max(5, top - labelFloor(st, rows));
    const avail = (PITCH_X - 5) * PPU;
    const { mw, fs, tw } = fitLabel(band, avail, (f) => {
      g.font = font(f * PPU);
      return g.measureText(st.svc.name).width;
    });

    const h = Math.max(mw, fs * 1.2);
    const midZ = top - h / 2;
    const left = st.cx - (mw + 2.5 + tw / PPU) / 2;
    const mx = X(left + mw / 2);
    const my = Y(midZ);
    const def = st.svc.logo ? logoFor(st.svc.logo) : null;
    if (def) {
      const [vx, vy, vw, vh] = def.vb.trim().split(/[\s,]+/).map(Number);
      const s = (mw * PPU) / Math.max(vw, vh);
      g.save();
      g.translate(mx, my);
      g.scale(s, s);
      g.translate(-vx - vw / 2, -vy - vh / 2);
      g.fillStyle = tint(def.color, dark);
      g.fill(new Path2D(def.d));
      g.restore();
    } else {
      const s = (mw * PPU) / 24;
      g.save();
      g.translate(mx, my);
      g.scale(s, s);
      g.translate(-12, -12);
      g.strokeStyle = ink.mark;
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.stroke(new Path2D(GLYPH_PATHS[glyphFor(st.svc)]));
      g.restore();
    }
    g.font = font(fs * PPU);
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = ink.name;
    g.fillText(st.svc.name, X(left + mw + 2.5), my);
  }
  return c;
}

const V = (p: number[]) => new THREE.Vector3(p[0], p[2], p[1]);

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function between(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 12), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

// Generate PCB trace geometry
function createTraceGeometry(traces: any[], faceY: number, traceHeight: number, dark: boolean) {
  const group = new THREE.Group();
  const pal = PALETTE[dark ? 'dark' : 'light'];
  const traceMat = new THREE.MeshStandardMaterial({
    color: pal.trace,
    roughness: 0.3,
    metalness: 0.7,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const traceLitMat = new THREE.MeshStandardMaterial({
    color: pal.traceLit,
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    emissive: pal.traceLit,
    emissiveIntensity: 0.8,
  });
  const viaMat = new THREE.MeshStandardMaterial({
    color: pal.via,
    roughness: 0.2,
    metalness: 0.9,
  });

  for (const tr of traces) {
    const dx = tr.to.x - tr.from.x;
    const dz = tr.to.z - tr.from.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) continue;

    // Create trace as thin rectangle
    const traceGeo = new THREE.PlaneGeometry(len, 1.2);
    const traceMesh = new THREE.Mesh(traceGeo, traceMat);
    traceMesh.rotation.x = -Math.PI / 2;
    traceMesh.position.set(
      tr.from.x + dx / 2,
      faceY + traceHeight,
      tr.from.z + dz / 2
    );
    traceMesh.rotation.z = -Math.atan2(dx, dz);
    traceMesh.userData = { traceId: tr.type, bay: tr.bay, baseMat: traceMat, litMat: traceLitMat };
    group.add(traceMesh);

    // Add vias at endpoints
    const viaGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.5, 8);
    const viaA = new THREE.Mesh(viaGeo, viaMat);
    viaA.position.set(tr.from.x, faceY + traceHeight + 0.25, tr.from.z);
    group.add(viaA);
    const viaB = new THREE.Mesh(viaGeo, viaMat);
    viaB.position.set(tr.to.x, faceY + traceHeight + 0.25, tr.to.z);
    group.add(viaB);
  }
  return group;
}

// Create hamburger jack (collapsible)
interface HamburgerJack {
  group: THREE.Group;
  baseMesh: THREE.Mesh;
  jackMesh: THREE.Mesh;
  lampMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  holeMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  expanded: boolean;
  targetY: number;
  serviceId: string;
}

type MatFn = (p: THREE.MeshStandardMaterialParameters) => THREE.Material;

function createHamburgerJack(
  st: any,
  pal: any,
  mat: MatFn,
  jackHeight: number,
  jackRadius: number,
  serviceId: string,
  lowQuality: boolean
): HamburgerJack {
  const group = new THREE.Group();
  group.position.set(st.cx, st.zc, st.faceY);
  group.userData.serviceId = serviceId;

  // Low quality: reduce segment counts
  const seg = lowQuality ? 8 : 24;
  const ringSeg = lowQuality ? 6 : 8;
  const torusSeg = lowQuality ? 6 : 20;
  const lampSeg = lowQuality ? 8 : 16;
  const holeSeg = lowQuality ? 8 : 18;
  const hitSeg = lowQuality ? 6 : 8;

  // Base plate (hamburger bun bottom)
  const baseGeo = new THREE.CylinderGeometry(jackRadius + 0.5, jackRadius + 0.5, 1.2, seg);
  const baseMat = mat({ color: pal.jackBody, roughness: 0.7, metalness: 0.3 });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.6;
  baseMesh.castShadow = !lowQuality;
  baseMesh.receiveShadow = !lowQuality;
  group.add(baseMesh);

  // Jack body (hamburger patty - collapsible)
  const jackGeo = new THREE.CylinderGeometry(jackRadius, jackRadius, jackHeight, seg);
  const jackMat = mat({ color: pal.jackBody, roughness: 0.6, metalness: 0.4 });
  const jackMesh = new THREE.Mesh(jackGeo, jackMat);
  jackMesh.position.y = jackHeight / 2 + 1.2;
  jackMesh.castShadow = !lowQuality;
  jackMesh.receiveShadow = !lowQuality;
  group.add(jackMesh);

  // Lamp inside jack (LED)
  const lampGeo = new THREE.CylinderGeometry(2.8, 2.8, 2.0, lampSeg);
  const lampMat = mat({ color: pal.off, roughness: 0.3, emissive: 0x000000 });
  const lampMesh = new THREE.Mesh(lampGeo, lampMat);
  lampMesh.rotation.x = Math.PI / 2;
  lampMesh.position.y = jackHeight + 1.2 + 10;
  lampMesh.castShadow = !lowQuality;
  group.add(lampMesh);

  // Ring (top bun)
  const ringGeo = new THREE.TorusGeometry(2.4, 0.7, ringSeg, torusSeg);
  const ringMat = mat({ color: pal.ring, roughness: 0.35, metalness: 0.55 });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = jackHeight + 1.2 + 0.9;
  ringMesh.castShadow = !lowQuality;
  group.add(ringMesh);

  // Hole (center of jack)
  const holeGeo = new THREE.CircleGeometry(2, holeSeg);
  const holeMat = mat({ color: pal.hole, roughness: 0.9, side: THREE.DoubleSide });
  const holeMesh = new THREE.Mesh(holeGeo, holeMat);
  holeMesh.position.y = jackHeight + 1.2 + 0.2;
  holeMesh.rotation.x = -Math.PI / 2;
  group.add(holeMesh);

  // Hit area (hamburger touch target)
  const hitGeo = new THREE.SphereGeometry(6.5, hitSeg, hitSeg);
  const pickMat = mat({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const hitMesh = new THREE.Mesh(hitGeo, pickMat);
  hitMesh.position.y = jackHeight / 2 + 1.2 + 5;
  hitMesh.userData.svc = serviceId;
  group.add(hitMesh);

  return {
    group,
    baseMesh,
    jackMesh,
    lampMesh,
    ringMesh,
    holeMesh,
    hitMesh,
    expanded: true,
    targetY: jackHeight / 2 + 1.2,
    serviceId,
  };
}

export default function Model3D({
  data,
  health,
  selected,
  hovered,
  theme,
  transparent = false,
  ambient = false,
  compact = false,
  lowQuality = false,
  interactive = true,
  onSelect,
  onHover,
  onReady,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const jackStates = useRef<Map<string, boolean>>(new Map());
  const apiRef = useRef<ModelApi>({
    focus: () => {},
    toggleJacks: () => {},
    toggleAllJacks: () => {},
    paint: () => {},
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !data) return;

    const world = buildWorld(data);
    const pal = PALETTE[theme];

    const junk: { dispose(): void }[] = [];
    const track = <T extends { dispose(): void }>(x: T) => { junk.push(x); return x; };

    const scene = new THREE.Scene();
    if (!transparent) {
      scene.background = new THREE.Color(pal.page);
      scene.fog = new THREE.Fog(pal.page, 700, 1600);
    }

    const camera = new THREE.PerspectiveCamera(38, 1, 1, 3000);
    if (compact) camera.position.set(182, 326, 412);
    else camera.position.set(175, 215, 470);

    // Low quality: disable antialias, reduce pixel ratio, simpler tone mapping
    const renderer = new THREE.WebGLRenderer({ 
      antialias: !lowQuality, 
      alpha: transparent,
      powerPreference: lowQuality ? 'low-power' : 'high-performance'
    });
    renderer.setPixelRatio(lowQuality ? 1 : Math.min(devicePixelRatio, 1.5));
    renderer.toneMapping = lowQuality ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = theme === 'light' ? 1.28 : 1.16;
    if (transparent) renderer.setClearColor(0x000000, 0);
    
    // Shadows: disable in low quality, reduce map size in normal
    renderer.shadowMap.enabled = !lowQuality;
    renderer.shadowMap.type = lowQuality ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    host.appendChild(renderer.domElement);

    // Low quality: skip PMREM/environment map (expensive)
    if (!lowQuality) {
      const pmrem = track(new THREE.PMREMGenerator(renderer));
      const env = track(pmrem.fromScene(new RoomEnvironment(), 0.04));
      scene.environment = env.texture;
    }

    const labels = new CSS2DRenderer();
    labels.domElement.className = 'mc-3d-labels';
    labels.domElement.style.position = 'absolute';
    labels.domElement.style.inset = '0';
    labels.domElement.style.pointerEvents = 'none';
    host.appendChild(labels.domElement);

    let controls: OrbitControls | null = null;
    if (interactive) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.09;
      controls.minDistance = 80;
      controls.maxDistance = 900;
      controls.maxPolarAngle = Math.PI * 0.88;
      controls.target.set(-4, compact ? 40 : 62, compact ? -6 : 6);
    } else {
      // Non-interactive: fixed camera for hero accent, subtle auto-rotate
      controls = null;
    }

    // Low quality: simpler lighting, no shadows
    scene.add(new THREE.AmbientLight(0xffffff, lowQuality ? 0.8 : (theme === 'light' ? 0.62 : 0.44)));

    if (!lowQuality) {
      const key = new THREE.DirectionalLight(0xffffff, theme === 'light' ? 1.5 : 1.6);
      key.position.set(190, 260, 230);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024); // Reduced from 2048
      key.shadow.camera.near = 40;
      key.shadow.camera.far = 1400;
      key.shadow.camera.left = -340;
      key.shadow.camera.right = 340;
      key.shadow.camera.top = 340;
      key.shadow.camera.bottom = -340;
      key.shadow.bias = -0.0006;
      key.shadow.normalBias = 1.2;
      scene.add(key);

      const rim = new THREE.DirectionalLight(theme === 'light' ? 0xc4b5ff : 0x9aaeff, theme === 'light' ? 0.7 : 1.05);
      rim.position.set(-280, 130, -190);
      scene.add(rim);

      const bounceA = new THREE.PointLight(theme === 'light' ? 0xff9d5c : 0x4d6bff, theme === 'light' ? 320 : 260, 900, 2);
      bounceA.position.set(-230, 190, 260);
      scene.add(bounceA);
      const bounceB = new THREE.PointLight(theme === 'light' ? 0x3ec6d8 : 0xa855f7, theme === 'light' ? 280 : 220, 900, 2);
      bounceB.position.set(240, 150, -120);
      scene.add(bounceB);
    } else {
      // Low quality: single directional light, no shadows
      const key = new THREE.DirectionalLight(0xffffff, 1.2);
      key.position.set(190, 260, 230);
      scene.add(key);
    }

    // Low quality: use MeshBasicMaterial (no lighting calculations) or simpler standard material
    const mat = (p: THREE.MeshStandardMaterialParameters) => {
      if (lowQuality) {
        // Only pass basic-material properties; standard-only keys would warn.
        const { color, map, transparent, opacity, depthWrite, side } = p;
        return track(new THREE.MeshBasicMaterial({ color, map, transparent, opacity, depthWrite: depthWrite !== false, side }));
      }
      return track(new THREE.MeshStandardMaterial({
        flatShading: theme === 'light',
        envMapIntensity: theme === 'light' ? 0.42 : 0.6,
        ...p,
      }));
    };
    const geo = <T extends THREE.BufferGeometry>(x: T) => track(x);

    const mixHex = (a: number, b: string, k: number) => {
      const m = /^#([0-9a-f]{6})$/i.exec(b);
      const n = m ? parseInt(m[1], 16) : a;
      const ch = (x: number, y: number) => Math.round(x + (y - x) * k);
      return (ch((a >> 16) & 255, (n >> 16) & 255) << 16)
        | (ch((a >> 8) & 255, (n >> 8) & 255) << 8)
        | ch(a & 255, n & 255);
    };
    const zonePanel = (hex: string) => mat({
      color: mixHex(pal.panel, hex, theme === 'light' ? 0.82 : 0.32),
      roughness: 0.68,
    });
    const zoneTrim = (hex: string) => mat({
      color: mixHex(pal.trim, hex, theme === 'light' ? 0.72 : 0.48),
      roughness: 0.55,
    });
    const zoneFloor = (hex: string) => mat({
      color: mixHex(pal.desk, hex, theme === 'light' ? 0.66 : 0.42),
      roughness: 0.82,
    });
    const plugMat = mat({ color: pal.plug, roughness: 0.4, metalness: 0.4 });
    const screwMat = mat({ color: pal.screw, roughness: 0.34, metalness: 0.8 });

    const screw = (x: number, z: number, faceZ: number) => {
      const seg = lowQuality ? 8 : 14;
      const s = new THREE.Mesh(geo(new THREE.CylinderGeometry(1.9, 1.9, 1.4, seg)), screwMat);
      s.rotation.x = Math.PI / 2;
      s.position.set(x, z, faceZ + 0.6);
      s.castShadow = !lowQuality;
      scene.add(s);
    };

    // Silicon board (PCB) - single large board behind all bays
    const boardMinX = world.bays[0].x0 - 16;
    const boardMaxX = world.bays[world.bays.length - 1].x1 + 16;
    const boardW = boardMaxX - boardMinX;
    const boardH = PANEL.z1 - PANEL.z0;
    const boardX = (boardMinX + boardMaxX) / 2;
    const boardZ = (PANEL.z0 + PANEL.z1) / 2;

    // Board substrate (FR4 fiberglass)
    const boardGeo = new THREE.BoxGeometry(boardW, 2.4, boardH);
    const boardMat = mat({ color: pal.board, roughness: 0.85, metalness: 0.1 });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.set(boardX, 1.2, boardZ);
    board.receiveShadow = true;
    scene.add(board);

    // Board edge highlight
    const edgeGeo = new THREE.BoxGeometry(boardW + 0.4, 2.8, boardH + 0.4);
    const edgeMat = mat({ color: pal.boardEdge, roughness: 0.6, metalness: 0.3 });
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    edge.position.set(boardX, 1.2, boardZ);
    edge.receiveShadow = true;
    scene.add(edge);

    // Circuit traces on board
    const tracesGroup = createTraceGeometry(world.traces, FACE_Y, 1.5, theme === 'dark');
    scene.add(tracesGroup);

    // Bays as panel faces on the board
    for (const bay of world.bays) {
      const h = PANEL.z1 - PANEL.z0;
      const bx = (bay.x0 + bay.x1) / 2;
      const panel = new THREE.Mesh(
        geo(new THREE.BoxGeometry(bay.w - 4, h, 1.6)),
        zonePanel(bay.zone.color)
      );
      panel.position.set(bx, 2.8, PANEL.y + PANEL.d / 2);
      panel.receiveShadow = true;
      scene.add(panel);

      // Trim bar
      const trim = new THREE.Mesh(
        geo(new THREE.BoxGeometry(bay.w - 26, 4, 2)),
        zoneTrim(bay.zone.color)
      );
      trim.position.set(bx, STRIP.zc, STRIP.faceY - 1.5);
      trim.castShadow = !lowQuality;
      scene.add(trim);

      // Floor stripe on desk
      const pad = new THREE.Mesh(
        geo(new THREE.BoxGeometry(bay.w, 2, 50)),
        zoneFloor(bay.zone.color)
      );
      pad.position.set(bx, 8.5, -11);
      pad.receiveShadow = true;
      scene.add(pad);

      for (const dx of [6, bay.w - 6]) for (const dz of [PANEL.z0 + 6, PANEL.z1 - 6]) screw(bay.x0 + dx, dz, FACE_Y);

      // Tier label
      const label = document.createElement('div');
      label.className = 'mc-3d-tier';
      label.textContent = bay.zone.label || bay.zone.name;
      label.style.borderLeft = `3px solid ${bay.zone.color}`;
      label.style.paddingLeft = '8px';
      const tag = new CSS2DObject(label);
      tag.position.set(bx, PANEL.z1 + 10, PANEL.y + PANEL.d / 2);
      scene.add(tag);
    }

    // Desk
    const deskMat = mat({ color: pal.desk, roughness: 0.85 });
    const desk = new THREE.Mesh(
      geo(new THREE.BoxGeometry(DESK.w, 8, DESK.d)),
      deskMat
    );
    desk.position.set(DESK.x + DESK.w / 2, 4, DESK.y + DESK.d / 2);
    desk.receiveShadow = true;
    scene.add(desk);

    // Create hamburger jacks for all stations
    const jackHeight = 22;
    const jackRadius = 4.2;
    const hamburgers = new Map<string, HamburgerJack>();
    const lamps = new Map<string, THREE.MeshStandardMaterial>();
    const glows = new Map<string, THREE.Sprite>();
    const rings = new Map<string, THREE.MeshStandardMaterial>();
    const cords: Record<string, THREE.Mesh[]> = {};

    const glowTex = track(glowTexture());

    for (const st of world.stations) {
      const id = st.svc.id;
      const hamburger = createHamburgerJack(st, pal, mat, jackHeight, jackRadius, id, lowQuality);
      scene.add(hamburger.group);
      hamburgers.set(id, hamburger);
      jackStates.current.set(id, true);

      const lamp = hamburger.lampMesh.material as THREE.MeshStandardMaterial;
      lamps.set(id, lamp);

      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: pal.lamp, transparent: true, opacity: 0,
        depthWrite: false, blending: THREE.AdditiveBlending
      }));
      glow.scale.setScalar(34);
      glow.position.copy(hamburger.lampMesh.position);
      scene.add(glow);
      glows.set(id, glow);

      rings.set(id, hamburger.ringMesh.material as THREE.MeshStandardMaterial);

      const hit = hamburger.hitMesh;
      hit.userData.svc = id;
    }

    // Screen-print faces
    const printOn = (x0: number, z0: number, w: number, h: number, stations: PrintStation[], faceZ: number) => {
      const tex = track(new THREE.CanvasTexture(drawFace({ x0, z0, w, h, stations }, theme === 'dark')));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const mesh = new THREE.Mesh(
        geo(new THREE.PlaneGeometry(w, h)),
        mat({ map: tex, transparent: true, depthWrite: false, roughness: 1, metalness: 0 }),
      );
      mesh.position.set(x0 + w / 2, z0 + h / 2, faceZ);
      mesh.receiveShadow = true;
      scene.add(mesh);
    };
    for (const bay of world.bays) {
      printOn(bay.x0, PANEL.z0, bay.w, PANEL.z1 - PANEL.z0, bay.stations, FACE_Y + 0.15);
    }

    // Face lookup
    const faceOf = new Map<string, number>();
    for (const st of world.stations) faceOf.set(st.node, st.faceY);
    for (const bay of world.bays) faceOf.set(bay.strip.node, STRIP.faceY);

    // Cords
    for (const c of world.conns) {
      const curve = new THREE.CatmullRomCurve3(c.route.map(V), false, 'catmullrom', 0.4);
      const tube = new THREE.Mesh(
        geo(new THREE.TubeGeometry(curve, Math.max(32, c.route.length * 10), CORD_R, 8, false)),
        mat({ color: pal.cord, roughness: 0.85 })
      );
      tube.castShadow = !lowQuality;
      scene.add(tube);
      for (const node of [c.a, c.b]) {
        const id = node.startsWith('svc:') ? node.slice(4) : null;
        if (id) (cords[id] ||= []).push(tube);
      }
      for (const [node, end] of [[c.a, c.endA], [c.b, c.endB]] as const) {
        const hole = { x: end[0], z: end[2] };
        const face = faceOf.get(node);
        if (!hole || face === undefined) continue;
        const plug = between(V([hole.x, face, hole.z]), V(end), 1.7, plugMat);
        plug.castShadow = !lowQuality;
        scene.add(plug);
      }
    }

    // Painting — emissive exists on standard/lambert materials only (low-quality uses basic)
    const setEmissive = (m: THREE.Material, color: number, intensity: number) => {
      const s = m as THREE.MeshStandardMaterial;
      if (!s.emissive) return;
      s.emissive.set(color);
      s.emissiveIntensity = intensity;
    };
    const paint = (sel: string | null, hov: string | null) => {
      for (const st of world.stations) {
        const id = st.svc.id;
        const on = !!health[id]?.online;
        const hamburger = hamburgers.get(id);
        if (!hamburger) continue;

        const lamp = lamps.get(id)!;
        lamp.color.set(on ? pal.lamp : pal.off);
        setEmissive(lamp, on ? pal.lamp : 0x000000, on ? (theme === 'light' ? 1.25 : 2.4) : 0);
        (glows.get(id)!.material as THREE.SpriteMaterial).opacity = on ? (theme === 'light' ? 0.36 : 0.72) : 0;

        rings.get(id)!.color.set(id === sel ? pal.lamp : id === hov ? pal.focus : pal.ring);

        // Animate hamburger jack height based on state
        const targetExpanded = id === sel || id === hov;
        if (hamburger.expanded !== targetExpanded) {
          hamburger.expanded = targetExpanded;
        }

        for (const mesh of cords[id] || []) {
          const m = mesh.material as THREE.MeshStandardMaterial;
          const lit = id === sel;
          m.color.set(lit ? pal.cordLit : pal.cord);
          setEmissive(m, lit ? pal.cordLit : 0x000000, lit ? (theme === 'light' ? 0.7 : 1.35) : 0);
        }

        // Light up traces connected to selected/hovered service
        tracesGroup.traverse((obj: THREE.Object3D) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.userData.bay) {
            const bayId = mesh.userData.bay;
            const bay = world.bays.find((b: any) => b.zone.id === bayId);
            if (bay && bay.stations.some((s: any) => s.svc.id === id)) {
              if (mesh.material === mesh.userData.baseMat) {
                mesh.material = id === sel || id === hov ? mesh.userData.litMat : mesh.userData.baseMat;
              }
            }
          }
        });
      }
    };

    // Animate hamburger jacks
    const animateHamburgers = () => {
      for (const [id, hamburger] of hamburgers) {
        const targetY = hamburger.expanded ? jackHeight / 2 + 1.2 : 0.6 + 0.6; // collapsed = just base
        const currentY = hamburger.jackMesh.position.y;
        const newY = THREE.MathUtils.lerp(currentY, targetY, 0.15);
        hamburger.jackMesh.position.y = newY;
        hamburger.jackMesh.scale.y = THREE.MathUtils.lerp(hamburger.jackMesh.scale.y, hamburger.expanded ? 1 : 0.15, 0.15);

        // Move lamp, ring, hole, hit with jack
        const offset = newY - (jackHeight / 2 + 1.2);
        hamburger.lampMesh.position.y = jackHeight + 1.2 + 10 + offset;
        hamburger.ringMesh.position.y = jackHeight + 1.2 + 0.9 + offset;
        hamburger.holeMesh.position.y = jackHeight + 1.2 + 0.2 + offset;
        hamburger.hitMesh.position.y = jackHeight / 2 + 1.2 + 5 + offset;

        if (glows.has(id)) {
          glows.get(id)!.position.y = hamburger.lampMesh.position.y;
        }
      }
    };

    // Picking
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    let dragged = false;
    let userTouched = false;

    const pickAt = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(Array.from(hamburgers.values()).map(h => h.hitMesh), false)[0];
      return hit ? (hit.object.userData.svc as string) : null;
    };

    const onMove = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) dragged = true;
      if (down || !onHover) return;
      const id = pickAt(e);
      renderer.domElement.style.cursor = id ? 'pointer' : '';
      onHover(id, e.clientX, e.clientY);
    };
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; dragged = false; userTouched = true; };
    const onUp = (e: PointerEvent) => {
      const wasDrag = dragged;
      down = null;
      dragged = false;
      if (!wasDrag) {
        const id = pickAt(e);
        if (id) {
          // Double-click to toggle jack
          const now = performance.now();
          if (hamburgers.has(id) && (hamburgers.get(id)!.group.userData.lastClick || 0) + 300 > now) {
            hamburgers.get(id)!.expanded = !hamburgers.get(id)!.expanded;
          }
          hamburgers.get(id)!.group.userData.lastClick = now;
        }
        onSelect?.(id ?? null);
      }
    };
    const onLeave = () => onHover?.(null, 0, 0);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointerleave', onLeave);

    // Keyboard: H to toggle all jacks, J to toggle hovered
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'h' || e.key === 'H') {
        const anyCollapsed = Array.from(hamburgers.values()).some(h => !h.expanded);
        for (const h of hamburgers.values()) h.expanded = anyCollapsed;
      }
      if (e.key === 'j' || e.key === 'J') {
        if (hovered && hamburgers.has(hovered)) {
          hamburgers.get(hovered)!.expanded = !hamburgers.get(hovered)!.expanded;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Render loop
    const target = new THREE.Vector3(-4, compact ? 40 : 62, compact ? -6 : 6);
    const camTo = new THREE.Vector3();
    const want = { on: false };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dirty = true;
    if (controls) controls.addEventListener('change', () => { dirty = true; });
    let raf = 0;
    const homeCam = camera.position.clone();
    const up = new THREE.Vector3(0, 1, 0);
    const drift = new THREE.Vector3();

    const tick = () => {
      raf = requestAnimationFrame(tick);
      
      if (!interactive) {
        // Non-interactive hero mode: slow auto-rotate around center
        if (ambient && !reduced.matches) {
          const t = performance.now();
          const a = Math.sin(t / 8000) * 0.02;
          const radius = camera.position.distanceTo(target);
          const height = camera.position.y - target.y;
          drift.set(
            radius * Math.sin(a),
            height + Math.cos(t / 6100) * 8,
            radius * Math.cos(a)
          );
          camera.position.copy(target).add(drift);
          camera.lookAt(target);
          dirty = true;
        }
      } else {
        // Interactive mode: original behavior
        if (ambient && !userTouched && !reduced.matches && !want.on) {
          const t = performance.now();
          const a = Math.sin(t / 4200) * 0.045;
          drift.copy(homeCam).sub(controls!.target).applyAxisAngle(up, a);
          drift.y += Math.cos(t / 6100) * 12;
          camera.position.copy(controls!.target).add(drift);
          camera.lookAt(controls!.target);
          dirty = true;
        }
        if (want.on) {
          if (reduced.matches || (controls!.target.distanceTo(target) < 0.6 && camera.position.distanceTo(camTo) < 1)) {
            controls!.target.copy(target);
            camera.position.copy(camTo);
            want.on = false;
          } else {
            controls!.target.lerp(target, 0.14);
            camera.position.lerp(camTo, 0.14);
          }
          dirty = true;
        }
      }
      animateHamburgers();
      if (!dirty) return;
      dirty = false;
      if (controls) controls.update();
      renderer.render(scene, camera);
      labels.render(scene, camera);
    };

    const resize = () => {
      dirty = true;
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h);
      labels.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    tick();

    apiRef.current = {
      paint: (sel: string | null, hov: string | null) => { paint(sel, hov); dirty = true; },
      focus(svcId) {
        if (!interactive) return; // No focus in hero mode
        const st = svcId ? world.stations.find((s: any) => s.svc.id === svcId) : null;
        if (!st) return;
        target.set(st.cx, st.zc + 4, st.faceY + 14);
        const dir = camera.position.clone().sub(controls!.target).normalize();
        camTo.copy(target).addScaledVector(dir, 300);
        want.on = true;
      },
      toggleJacks(svcId) {
        if (hamburgers.has(svcId)) hamburgers.get(svcId)!.expanded = !hamburgers.get(svcId)!.expanded;
      },
      toggleAllJacks(show) {
        for (const h of hamburgers.values()) h.expanded = show;
      },
    };
    paint(selected, hovered);
    onReady?.(apiRef.current);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      for (const item of junk) item.dispose();
      controls?.dispose();
      renderer.dispose();
      labels.domElement.remove();
      renderer.domElement.remove();
    };
  }, [data, theme, transparent, ambient, compact, lowQuality, health]);

  useEffect(() => { apiRef.current.paint(selected, hovered); }, [selected, hovered, health]);

  return <div ref={hostRef} className="mc-3d" role="img" aria-label="3D model of the AcharyLab switchboard: drag to turn, scroll to zoom, H to toggle all jacks, J to toggle hovered" />;
}