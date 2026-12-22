import { APPS, JUICE_PANEL, ME, MENU_APPS } from '../content'
import { appHref } from '../hooks/useRoute'
import { scrollToLock } from '../hooks/useUnlock'
import Dropdown, { MenuItem, MenuNote, MenuSep } from './Dropdown'
import { Battery, HomeTile, I, Wifi } from './Icons'
import { useUI } from './ui'

// A menu bar app of mine, opened from the menu bar like the real one: its panel, then a way to get it.
function MenuApp({ app: { id, src, w, h, tip }, trigger }) {
  const app = APPS[id]
  return (
    <Dropdown label={app.name} align="under" tip={tip} className="mb-app" trigger={trigger ?? <img className="mb-app-icon" src={app.icon} alt="" width="19" height="19" />}>
      <img className="mb-panel" src={src} width={w} height={h} alt={`${app.name}’s menu bar panel`} />
      <a className="mb-get" href={appHref(id)}>
        <span>
          <b>{app.name}</b>
          {app.row ?? app.subtitle}
        </span>
        <span className="pill">View</span>
      </a>
    </Dropdown>
  )
}

// The Mac menu bar. On the lock screen only the status items show; the menus slide in on unlock.
export default function MenuBar({ clock }) {
  const ui = useUI()
  return (
    <header className="menubar">
      <nav className="mb-menu" aria-label="Menu bar">
        <Dropdown label="Sebastian menu" className="mb-logo-dd" trigger={<span className="mb-logo"><HomeTile /></span>}>
          <MenuItem onClick={ui.openAbout}>About This Developer</MenuItem>
          <MenuSep />
          <MenuItem onClick={ui.openSpotlight} hint="⌘K">
            Spotlight Search…
          </MenuItem>
          <MenuItem href="#contact">Hire Sebastian…</MenuItem>
          <MenuSep />
          <MenuItem onClick={ui.sleep}>Sleep</MenuItem>
          <MenuItem onClick={scrollToLock} hint="⌃⌘Q">
            Lock Screen
          </MenuItem>
        </Dropdown>
        <b>{ME.first}</b>
        <a href="#mac">Mac</a>
        <a href="#apps">iPhone</a>
        <a href="#clients">Websites</a>
        <a href="#about">About</a>
        <a className="mb-wide" href="#contact">
          Contact
        </a>
      </nav>

      <div className="mb-status">
        {MENU_APPS.map((app) => (
          <MenuApp key={app.id} app={app} />
        ))}
        <MenuApp app={JUICE_PANEL} trigger={<Battery />} />
        <Dropdown label="Wi-Fi" align="right" trigger={<Wifi />}>
          <MenuNote title="Wi-Fi">Connected</MenuNote>
          <MenuSep />
          <MenuItem disabled>
            <I name="check" /> Prague 5G
          </MenuItem>
          <MenuSep />
          <MenuNote>Other Networks</MenuNote>
          <MenuItem disabled>Pretty Fly for a Wi-Fi</MenuItem>
          <MenuItem disabled>Bill Wi the Science Fi</MenuItem>
          <MenuItem disabled>FBI Surveillance Van #3</MenuItem>
        </Dropdown>
        <button className="dd-btn" type="button" aria-label="Spotlight Search" onClick={ui.openSpotlight}>
          <I name="search" />
        </button>
        <span className="mb-clock">{clock}</span>
      </div>
    </header>
  )
}
