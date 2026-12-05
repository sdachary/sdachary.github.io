/** ============================================================================
 *  ICON MAP — Type-safe icon lookup for dynamic rendering
 *  ============================================================================ */

import {
  Monitor,
  Database,
  GitBranch,
  DesktopTower,
  Lightning,
  Terminal,
  Globe,
  WifiHigh,
  Shield,
  Cloud,
  HardDrive,
  Code,
  Calendar,
  MapPin,
  Briefcase,
  GraduationCap,
  Sparkle,
  EnvelopeSimple,
  LinkedinLogo,
  GithubLogo,
  ArrowUpRight,
  CaretRight,
  MagnifyingGlass,
  Stack,
  ArrowCounterClockwise,
  Play,
  Pause,
  ArrowRight,
  Lock,
} from '@phosphor-icons/react';

import type { ComponentType, SVGProps } from 'react';

// Phosphor icon props
type PhosphorIconProps = SVGProps<SVGSVGElement> & {
  size?: number;
  weight?: 'regular' | 'bold' | 'light' | 'thin' | 'fill';
  color?: string;
};

export type IconName =
  | 'monitor'
  | 'database'
  | 'gitbranch'
  | 'server'
  | 'zap'
  | 'terminal'
  | 'globe'
  | 'wifi'
  | 'shield'
  | 'cloud'
  | 'harddrive'
  | 'code'
  | 'calendar'
  | 'mappin'
  | 'briefcase'
  | 'graduationcap'
  | 'sparkle'
  | 'mail'
  | 'linkedin'
  | 'github'
  | 'externallink'
  | 'chevronright'
  | 'search'
  | 'layers'
  | 'rotateccw'
  | 'play'
  | 'pause'
  | 'arrowright'
  | 'stack'
  | 'lock';

const ICON_MAP: Record<IconName, ComponentType<PhosphorIconProps>> = {
  monitor: Monitor,
  database: Database,
  gitbranch: GitBranch,
  server: DesktopTower,
  zap: Lightning,
  terminal: Terminal,
  globe: Globe,
  wifi: WifiHigh,
  shield: Shield,
  cloud: Cloud,
  harddrive: HardDrive,
  code: Code,
  calendar: Calendar,
  mappin: MapPin,
  briefcase: Briefcase,
  graduationcap: GraduationCap,
  sparkle: Sparkle,
  mail: EnvelopeSimple,
  linkedin: LinkedinLogo,
  github: GithubLogo,
  externallink: ArrowUpRight,
  chevronright: CaretRight,
  search: MagnifyingGlass,
  layers: Stack,
  stack: Stack,
  rotateccw: ArrowCounterClockwise,
  play: Play,
  pause: Pause,
  arrowright: ArrowRight,
  lock: Lock,
};

export function getIcon(name: IconName): ComponentType<PhosphorIconProps> {
  return ICON_MAP[name] || Monitor;
}

export function Icon({ name, size = 16, weight = 'regular', color, style, ...props }: { name: IconName; size?: number; weight?: 'regular' | 'bold' | 'light' | 'thin' | 'fill'; color?: string; style?: React.CSSProperties } & PhosphorIconProps) {
  const IconComponent = ICON_MAP[name] || Monitor;
  return <IconComponent size={size} weight={weight} color={color} style={style} {...props} />;
}