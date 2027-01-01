import { describe, it, expect } from 'vitest'
import { blastRadius, layoutBoard, project, route, along } from './graph-model'
import { CONNECTIONS, INFRASTRUCTURE_DATA, SERVICES } from '../data/infrastructure'

const impact = (id: string) => {
  const { down, degraded } = blastRadius(id, CONNECTIONS)
  return { down: [...down].sort(), degraded: [...degraded].sort() }
}

describe('blast radius', () => {
  it('takes down what reads the database, not the network that reaches it', () => {
    expect(impact('pg16').down).toEqual(['chitragupta', 'mcp-hub', 'sadhan', 'sadhan-server', 'sampada-web', 'vishwakarma'])
    expect(impact('pg16').degraded).toEqual([])
  })

  it('cascades through a hard dependency into soft ones', () => {
    expect(impact('unbound')).toEqual({ down: ['pihole'], degraded: ['pixel-10a'] })
  })

  it('marks tailnet clients as degraded, not down', () => {
    expect(impact('tailscale')).toEqual({ down: [], degraded: ['pixel-10a', 'workstation'] })
  })

  it('is empty for a service nothing relies on', () => {
    expect(impact('portfolio')).toEqual({ down: [], degraded: [] })
  })
})

describe('board layout', () => {
  const layout = layoutBoard(INFRASTRUCTURE_DATA.zones)

  it('gives every service its own position', () => {
    const keys = [...layout.services.values()].map(p => `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`)
    expect(new Set(keys).size).toBe(SERVICES.length)
  })

  it('keeps the camera target in the middle of the view', () => {
    const target = layout.services.get('sadhan')!
    const p = project(target, { yaw: 1.3, pitch: 0.5, zoom: 2, target }, 400, 300, 200)
    expect([p.x, p.y, p.scale]).toEqual([400, 300, 1])
  })
})

describe('traces', () => {
  const a = { x: 0, y: 0, z: 1 }
  const b = { x: 2, y: 0, z: -1 }

  it('starts and ends on the two blocks and only turns at right angles', () => {
    const points = route(a, b, 2)
    expect(points[0]).toEqual(a)
    expect(points[points.length - 1]).toEqual(b)
    points.slice(1).forEach((p, i) => expect(p.x === points[i].x || p.z === points[i].z).toBe(true))
    expect(along(points, 0)).toEqual(a)
    expect(along(points, 1)).toEqual(b)
  })
})
