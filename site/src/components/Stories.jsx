import { APPS, STORIES } from '../content'
import { appHref } from '../hooks/useRoute'

// A big "Today" card that shows the app itself. What it shows lives in STORIES (content.js).
export function Story({ id }) {
  const s = STORIES[id]
  return (
    <a className={`story${s.wide ? ' story-wide' : ''}${s.fan ? ' story-fan' : ''}`} data-app={id} href={appHref(id)}>
      <span className="story-copy">
        {s.icon && <img src={APPS[id].icon} alt={APPS[id].name} width="54" height="54" />}
        <h3>{s.title}</h3>
        <span>{s.by}</span>
      </span>
      {s.art.map(([cls, src, w, h]) => (
        <img key={src} className={`story-art ${cls}`} src={src} alt="" width={w} height={h} decoding="async" />
      ))}
      {s.cta && <span className="story-cta">{s.cta}</span>}
    </a>
  )
}
