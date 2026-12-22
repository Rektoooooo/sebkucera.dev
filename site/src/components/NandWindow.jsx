import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { NAND } from '../content'

// Easter egg: "Nothing but NAND", a handheld game whose chip is simulated gate by gate, in its own Mac
// window. It's the live site in a frame, so it's always the newest version, and closing the window stops it.
export default function NandWindow({ onClose }) {
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [state, setState] = useState('loading') // 'loading', 'ready' or 'offline'
  const drag = useRef(null)
  const frame = useRef(null)
  const closeBtn = useRef(null)

  useEffect(() => {
    const opener = document.activeElement
    closeBtn.current?.focus({ preventScroll: true })
    // a frame can't tell us it failed, so ask first
    let live = true
    fetch(NAND.url, { mode: 'no-cors', signal: AbortSignal.timeout(8000) })
      .then(() => live && setState('ready'))
      .catch(() => live && setState('offline'))
    return () => {
      live = false
      opener?.focus?.({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  const start = (e) => {
    if (e.target.closest('button, a')) return
    drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (d) setPos({ x: Math.max(-innerWidth / 2, Math.min(innerWidth / 2, e.clientX - d.x)), y: Math.max(-40, Math.min(innerHeight / 2, e.clientY - d.y)) })
  }
  const end = () => {
    drag.current = null
  }

  return createPortal(
    <div className="nand-win" role="dialog" aria-label={NAND.title} style={{ '--dx': `${pos.x}px`, '--dy': `${pos.y}px` }}>
      <div className="nand-bar" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <button className="nand-close" ref={closeBtn} type="button" aria-label="Close" title="Close" onClick={onClose} />
        <b>{NAND.title}</b>
        <a href={NAND.url} target="_blank" rel="noopener noreferrer">
          Full screen
        </a>
      </div>
      {state === 'ready' ? (
        <iframe ref={frame} src={NAND.url} title={NAND.title} allow="autoplay; fullscreen" onLoad={() => frame.current?.focus()} />
      ) : (
        <p className="nand-note" role="status">
          {state === 'loading' ? NAND.loading : NAND.offline}
        </p>
      )}
    </div>,
    document.body
  )
}
