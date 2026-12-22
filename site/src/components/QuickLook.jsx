import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { I } from './Icons'

// Quick Look for screenshots: opens one large over everything. Arrow keys, the buttons or a click on the
// picture move on; Escape, Space or a click outside closes it.
export default function QuickLook({ app, index, setIndex, onClose }) {
  const box = useRef(null)
  const shot = app.shots[index]
  const count = app.shots.length
  const go = (d) => setIndex((index + d + count) % count)

  useEffect(() => {
    const opener = document.activeElement
    box.current?.focus({ preventScroll: true })
    return () => opener?.focus?.({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setIndex((index + 1) % count)
      else if (e.key === 'ArrowLeft') setIndex((index - 1 + count) % count)
      else if (e.key === 'Escape' || (e.key === ' ' && e.target === box.current)) onClose()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, count, setIndex, onClose])

  return createPortal(
    <div className="ql" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ql-win" role="dialog" aria-modal="true" aria-label={`${app.name} screenshot ${index + 1} of ${count}`} tabIndex={-1} ref={box}>
        <div className="ql-bar">
          <button type="button" aria-label="Close" onClick={onClose}>
            ✕
          </button>
          <b>{app.name}</b>
          {count > 1 && (
            <span>
              <button type="button" aria-label="Previous screenshot" onClick={() => go(-1)}>
                <I name="chevLeft" />
              </button>
              {index + 1} of {count}
              <button className="ql-next" type="button" aria-label="Next screenshot" onClick={() => go(1)}>
                <I name="chevLeft" />
              </button>
            </span>
          )}
        </div>
        <img key={shot.src} src={shot.src} width={shot.w} height={shot.h} style={{ '--ratio': shot.w / shot.h }} alt={`${app.name} screenshot ${index + 1}`} onClick={() => count > 1 && go(1)} />
      </div>
    </div>,
    document.body
  )
}
