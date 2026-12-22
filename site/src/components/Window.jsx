import { useRef, useState } from 'react'
import { SECTIONS } from '../sections'
import { I } from './Icons'
import { useUI } from './ui'

const TABS = SECTIONS.filter((s) => s.id !== 'contact')

// The App Store window. On a Mac it floats over the desktop: drag it by its toolbar, close or minimise it
// to the Dock, or zoom it. On a phone it's just the page.
export default function Window({ state, setState, active, children }) {
  const ui = useUI()
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const drag = useRef(null)
  const win = useRef(null)

  const start = (e) => {
    if (e.button !== 0 || e.target.closest('button, a') || state === 'zoomed') return
    const r = win.current.getBoundingClientRect()
    drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y, minY: pos.y - r.top + 38, minX: pos.x - r.right + 160, maxX: pos.x + innerWidth - r.left - 160, maxY: pos.y + innerHeight - r.top - 130 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (d) setPos({ x: Math.min(d.maxX, Math.max(d.minX, e.clientX - d.x)), y: Math.min(d.maxY, Math.max(d.minY, e.clientY - d.y)) })
  }
  const end = () => {
    drag.current = null
  }
  const zoom = () => setState(state === 'zoomed' ? 'open' : 'zoomed')

  return (
    <main className="window" ref={win} data-state={state} inert={state === 'hidden'} style={{ '--dx': `${pos.x}px`, '--dy': `${pos.y}px` }}>
      <div className="toolbar" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onDoubleClick={(e) => !e.target.closest('button, a') && zoom()}>
        <div className="lights">
          <button type="button" aria-label="Close window" title="Close" onClick={() => setState('hidden')} />
          <button type="button" aria-label="Minimise window" title="Minimise" onClick={() => setState('hidden')} />
          <button type="button" aria-label="Zoom window" title="Zoom" onClick={zoom} />
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((s) => (
            <a key={s.id} className={active === s.id || (s.id === 'about' && active === 'contact') ? 'on' : undefined} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
        </nav>
        <button className="tool-search" type="button" onClick={ui.openSpotlight} aria-label="Search" title="Search (⌘K)">
          <I name="search" />
        </button>
      </div>
      <div className="content">{children}</div>
    </main>
  )
}
