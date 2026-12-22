import { APPS, HIRE, ME } from '../content'
import releases from '../data/releases.json'
import { shortDate } from '../format'
import { appHref } from '../hooks/useRoute'
import WeatherWidget from './WeatherWidget'

// The newest release across all apps, from the release snapshot (refreshed nightly).
const [newsId, news] = Object.entries(releases)
  .filter(([id, r]) => APPS[id] && r?.date)
  .sort(([, a], [, b]) => b.date.localeCompare(a.date))[0] ?? [null, null]

// Desktop widgets, left of the App Store window.
export default function Widgets() {
  return (
    <aside className="widgets" aria-label="Widgets">
      <a className="widget w-me" href="#about">
        <img src="/img/sebastian.jpg" alt="" />
        <span>
          <b>
            {ME.first} {ME.last}
          </b>
          {ME.role}
        </span>
      </a>
      <div className="widget w-hire">
        <span>
          <i className="live" /> {HIRE.status}
        </span>
        <b>Need an app or a website?</b>
        <a className="side-cta" href="#contact">
          Let’s talk
        </a>
      </div>
      <WeatherWidget />
      {news && (
        <a className="widget w-news" href={appHref(newsId)}>
          <img src={APPS[newsId].icon} alt="" width="38" height="38" />
          <span>
            <b>
              {APPS[newsId].name} {news.version}
            </b>
            Released {shortDate(news.date)}
          </span>
        </a>
      )}
    </aside>
  )
}
