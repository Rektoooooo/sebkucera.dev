import { APPS, DISCOVER, ME } from '../content'
import { appHref } from '../hooks/useRoute'
import { scrollToLock } from '../hooks/useUnlock'
import About from './About'
import { Story } from './Stories'
import { useUI } from './ui'

// A client website, shown in a little Safari window.
function SiteCard({ id }) {
  const app = APPS[id]
  return (
    <a className="card site" href={appHref(id)}>
      <div className="site-window" aria-hidden="true">
        <div className="site-bar">
          <span className="site-lights">
            <i />
            <i />
            <i />
          </span>
          <span className="site-url">{app.site}</span>
        </div>
        <img src={app.shots[0].src} alt="" width={app.shots[0].w} height={app.shots[0].h} loading="lazy" decoding="async" />
      </div>
      <div className="site-meta">
        <img src={app.icon} alt="" width="44" height="44" />
        <div>
          <b>{app.name}</b>
          <span>{app.subtitle}</span>
        </div>
        <span className="pill">View</span>
      </div>
    </a>
  )
}

export function AppRow({ id, onClick }) {
  const app = APPS[id]
  return (
    <a className="row" href={appHref(id)} onClick={onClick}>
      <img src={app.icon} alt="" width="58" height="58" />
      <div>
        <b>{app.name}</b>
        <span>{app.row ?? app.subtitle}</span>
      </div>
      <span className="pill">View</span>
    </a>
  )
}

function Section({ id, title, note, children }) {
  return (
    <section className="sec" id={id}>
      <div className="sec-head">
        <h2>{title}</h2>
        <span>{note}</span>
      </div>
      {children}
    </section>
  )
}

// Today: the App Store window's front page.
export default function Discover({ time }) {
  const ui = useUI()
  return (
    <div className="discover" id="top">
      {/* on a Mac the photo widget introduces Sebastian; phones have no desktop, so they get this */}
      <header className="hello">
        <div>
          <h2>Hi, I’m {ME.first}.</h2>
          <p>{ME.pitch}</p>
        </div>
        <button type="button" onClick={ui.openAbout} title="About This Developer">
          <img src={ME.avatar} alt="" width="60" height="60" />
        </button>
      </header>

      <Story id={DISCOVER.featured} />

      <Section id="mac" title="For the Mac" note="Five free, two with a free trial">
        <div className="stories">
          {DISCOVER.mac.map((id) => (
            <Story key={id} id={id} />
          ))}
        </div>
        <div className="more mac-rows">
          {DISCOVER.macRows.map((id) => (
            <AppRow key={id} id={id} />
          ))}
        </div>
      </Section>

      <Section id="apps" title="On your iPhone" note="Free on the App Store">
        <div className="stories">
          {DISCOVER.appStore.map((id) => (
            <Story key={id} id={id} />
          ))}
        </div>
        <div className="more mac-rows">
          {DISCOVER.appStoreRows.map((id) => (
            <AppRow key={id} id={id} />
          ))}
        </div>
      </Section>

      <Section id="more" title="More by Sebastian" note="Side projects and experiments">
        <div className="more">
          {DISCOVER.more.map((id) => (
            <AppRow key={id} id={id} />
          ))}
        </div>
      </Section>

      <Section id="clients" title="Websites" note="Home Row, plus sites I’ve built for clients">
        <div className="sites">
          {DISCOVER.websites.map((id) => (
            <SiteCard key={id} id={id} />
          ))}
        </div>
      </Section>

      <About />

      <footer className="foot">
        <span>
          © 2026 {ME.first} {ME.last} · Prague · {time} · Weather by{' '}
          <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">
            Open-Meteo
          </a>
        </span>
        <button type="button" onClick={scrollToLock}>
          Lock Screen <span className="kbd">⌃⌘Q</span>
        </button>
      </footer>
    </div>
  )
}
