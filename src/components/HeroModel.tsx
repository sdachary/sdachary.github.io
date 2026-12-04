import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import type { ManacitraData } from '../manacitra/types'

// three.js is a separate chunk — the hero copy paints before the board arrives.
const Model3D = lazy(() => import('../manacitra/scene/Model3D'))

const readTheme = (): 'light' | 'dark' =>
  document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** A dead GPU must never take the whole portfolio down with it. */
class BoardBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed
      ? <div className="hero-model-wait">the 3D board needs WebGL · the map still works</div>
      : this.props.children
  }
}

/**
 * Subtle isometric hero accent — a non-interactive, auto-rotating board that
 * links to the full Manacitra map. Transparent, ambient, compact.
 */
export default function HeroModel({ data }: { data: ManacitraData | null }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme)
  const [webgl] = useState(supportsWebGL)

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => setTheme(readTheme()))
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  return (
    <div className="hero-model">
      {data && webgl ? (
        <BoardBoundary>
          <Suspense fallback={<div className="hero-model-wait"><i /> building the board</div>}>
            <Model3D
              data={data}
              health={data.health}
              selected={null}
              hovered={null}
              theme={theme}
              transparent
              ambient
              compact
              interactive={false}
              lowQuality={false}
              onSelect={() => {
                window.open(
                  import.meta.env.BASE_URL + 'manacitra.html?view=model&quiet=1',
                  '_blank',
                  'noreferrer',
                )
              }}
            />
          </Suspense>
        </BoardBoundary>
      ) : (
        <div className="hero-model-wait"><i /> {webgl ? 'connecting to the estate' : 'the 3D board needs WebGL · the map still works'}</div>
      )}
    </div>
  )
}