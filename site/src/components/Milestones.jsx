import { useEffect, useRef, useState } from 'react'
import { APPS } from '../content'
import github from '../data/github.json'
import releases from '../data/releases.json'
import { monthYear as month } from '../format'
import { appHref } from '../hooks/useRoute'
import { contentBox, isDesktop, prefersStill } from '../hooks/useUnlock'
import { GitHubMark } from './Icons'

// A timeline built from real dates: joining GitHub, then each app's first release (or its launch date,
// for apps without App Store or GitHub releases).
function milestones() {
  const items = Object.entries(releases).map(([id, r]) => {
    const app = APPS[id]
    return {
      key: id,
      date: r.first.date,
      href: appHref(id),
      icon: app.icon,
      title: r.store ? `${app.name} on the App Store` : `${app.name} ${r.first.version}`,
      note: r.store ? `Version ${r.version}` : r.count > 1 ? `${r.count} releases so far` : 'First release',
    }
  })
  for (const [id, app] of Object.entries(APPS)) {
    if (app.launched && !releases[id]) {
      items.push({ key: id, date: app.launched.date, href: appHref(id), icon: app.icon, title: `${app.name} launched`, note: app.launched.note })
    }
  }
  if (github.joinedDate) items.push({ key: 'github', date: github.joinedDate, title: 'Joined GitHub', note: 'Where it all lives' })
  return items.sort((a, b) => a.date.localeCompare(b.date))
}

export default function Milestones() {
  const items = milestones()
  const card = useRef(null)
  const scroller = useRef(null)
  // With reduced motion the row just opens on the newest launches and scrolls sideways by hand.
  const [still] = useState(prefersStill)

  // While the card sits in view, the mouse wheel or trackpad slides the row instead of the page: the
  // page (and everything above and below the card) stays put until the row reaches its end, then
  // scrolls on. Scrolling back up slides it back first. Eased, so wheel notches glide.
  useEffect(() => {
    const el = scroller.current
    const max = () => el.scrollWidth - el.clientWidth
    if (still) {
      el.scrollLeft = max()
      return
    }
    let current = el.scrollLeft
    let goal = current
    let frame = 0
    const glide = () => {
      const gap = goal - current
      current = Math.abs(gap) < 0.5 ? goal : current + gap * 0.2
      el.scrollLeft = current
      frame = current === goal ? 0 : requestAnimationFrame(glide)
    }
    // In view: the whole card is on screen and its middle is above about 60% of the window, so the slide
    // starts once the card has come up a little, not the moment it appears.
    const inView = () => {
      const r = card.current.getBoundingClientRect()
      const box = isDesktop() ? contentBox().getBoundingClientRect() : { top: 40, bottom: innerHeight - 8 }
      return r.top >= box.top - 2 && r.bottom <= box.bottom + 2 && (r.top + r.bottom) / 2 <= box.top + (box.bottom - box.top) * 0.62
    }
    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // pinch-zoom and sideways swipes stay native
      const room = max() // 0 on phones (a vertical list) or when every stop fits
      if (!room || !inView()) return
      if (!frame) current = goal = el.scrollLeft // pick up where a manual sideways scroll left it
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
      if ((dy > 0 && goal >= room) || (dy < 0 && goal <= 0)) return // at an end: the page scrolls on
      e.preventDefault()
      goal = Math.min(room, Math.max(0, goal + dy))
      if (!frame) frame = requestAnimationFrame(glide)
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('wheel', onWheel)
      cancelAnimationFrame(frame)
    }
  }, [still])

  return (
    <div className="card milestones" ref={card}>
      <div className="eyebrow">Timeline</div>
      <h3>Shipped so far</h3>
      <div className="ms-scroll" ref={scroller} data-wheel={still ? undefined : ''}>
        <ol className="ms-list">
          {items.map((m) => {
            const body = (
              <>
                <span className="ms-dot" aria-hidden="true" />
                <time dateTime={m.date}>{month(m.date)}</time>
                {m.icon ? (
                  <img src={m.icon} alt="" width="44" height="44" />
                ) : (
                  <span className="ms-gh" aria-hidden="true">
                    <GitHubMark />
                  </span>
                )}
                <b>{m.title}</b>
                <span className="ms-note">{m.note}</span>
              </>
            )
            return <li key={m.key}>{m.href ? <a href={m.href}>{body}</a> : <div>{body}</div>}</li>
          })}
        </ol>
      </div>
    </div>
  )
}
