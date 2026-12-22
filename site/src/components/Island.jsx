import { useEffect, useRef, useState } from 'react'
import { APPS } from '../content'
import { appHref } from '../hooks/useRoute'

// Clawd Island as it looks on a Mac with the pill-shaped camera cutout: a floating pill (the app's own
// "Done" state) that grows into the "Claude finished" panel when clicked, and shrinks back.
export default function Island() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div className="island" data-open={open ? '' : undefined} ref={ref}>
      <button type="button" className="island-hit" aria-expanded={open} aria-label="Clawd Island: Claude is done" onClick={() => setOpen((o) => !o)}>
        <img className="island-pill" src="/img/mac/island-pill.webp" alt="" width="544" height="68" />
        <img className="island-panel" src="/img/mac/island-panel.webp" alt="" width="1296" height="452" />
      </button>
      <div className="island-foot" inert={!open}>
        <span>{APPS.clawdisland.subtitle}</span>
        <a href={appHref('clawdisland')} onClick={() => setOpen(false)}>
          Get Clawd Island
        </a>
      </div>
    </div>
  )
}
