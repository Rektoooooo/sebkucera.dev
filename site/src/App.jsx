import { useCallback, useEffect, useMemo, useState } from 'react'
import AboutWindow from './components/AboutWindow'
import AppPage from './components/AppPage'
import Discover from './components/Discover'
import Dock from './components/Dock'
import LockScreen from './components/LockScreen'
import MenuBar from './components/MenuBar'
import Confetti, { Banner } from './components/Party'
import Island from './components/Island'
import NandWindow from './components/NandWindow'
import Spotlight from './components/Spotlight'
import TabBar from './components/TabBar'
import { UI } from './components/ui'
import Widgets from './components/Widgets'
import Window from './components/Window'
import { LINKS, NAND } from './content'
import { useKonami } from './hooks/useKonami'
import { usePragueClock } from './hooks/usePragueClock'
import { useRoute } from './hooks/useRoute'
import { useScrollSpy } from './hooks/useScrollSpy'
import { isDesktop, useUnlock } from './hooks/useUnlock'
import { SECTIONS } from './sections'

const SECTION_IDS = SECTIONS.map((s) => s.id)

export default function App() {
  const route = useRoute()
  const clock = usePragueClock()
  const active = useScrollSpy(SECTION_IDS, !route.app)
  const [burst, setBurst] = useState(0)
  const [notice, setNotice] = useState(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [nandOpen, setNandOpen] = useState(false)
  const [asleep, setAsleep] = useState(false)
  const [win, setWin] = useState('open') // the App Store window: 'open', 'zoomed' or 'hidden'

  useUnlock()

  const ui = useMemo(() => {
    const notify = (n) => setNotice({ ...n, id: Date.now() })
    return {
      notify,
      openAbout: () => setAboutOpen(true),
      openSpotlight: () => setSpotlightOpen(true),
      sleep: () => setAsleep(true),
      // a phone has no room for a window, so the game gets the whole screen there
      openNand: () => (isDesktop() ? setNandOpen(true) : window.location.assign(NAND.url)),
      openWindow: () => setWin((w) => (w === 'hidden' ? 'open' : w)),
      party: () => {
        setBurst((n) => n + 1)
        notify({ title: 'Konami code accepted', text: '30 extra lives added to your account. Use them wisely.' })
      },
      copyEmail: () =>
        navigator.clipboard
          ?.writeText(LINKS.email)
          .then(() => notify({ title: 'Email copied', text: `${LINKS.email} is on your clipboard.` }))
          .catch(() => window.location.assign(`mailto:${LINKS.email}`)),
    }
  }, [])

  useKonami(ui.party)

  // Going anywhere on the site brings a hidden window back.
  useEffect(() => {
    ui.openWindow()
  }, [route, ui])

  // ⌘K / Ctrl+K (or "/" outside a text field) opens Spotlight; any key or click wakes the Mac.
  useEffect(() => {
    const onKey = (e) => {
      if (asleep) return setAsleep(false)
      const typing = e.target.closest?.('input, textarea')
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault()
        setSpotlightOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [asleep])

  return (
    <UI.Provider value={ui}>
      <div className="wall" aria-hidden="true" />
      <button className="castle-light" type="button" aria-label="Someone left a light on in the castle" onClick={ui.openNand} />
      <MenuBar clock={clock.menubar} />
      <LockScreen date={clock.date} />
      <div className="spacer" />
      <Island />
      <Widgets />
      <Window state={win} setState={setWin} active={active}>
        {route.app ? <AppPage key={route.app} id={route.app} /> : <Discover time={clock.time} />}
      </Window>
      <Dock openApp={route.app} />
      <TabBar active={active} />
      {aboutOpen && <AboutWindow onClose={() => setAboutOpen(false)} />}
      {nandOpen && <NandWindow onClose={() => setNandOpen(false)} />}
      {spotlightOpen && <Spotlight onClose={() => setSpotlightOpen(false)} />}
      <Banner notice={notice} />
      <Confetti burst={burst} />
      {asleep && (
        <button className="sleep" type="button" onClick={() => setAsleep(false)} aria-label="Wake">
          <span>Click anywhere to wake</span>
        </button>
      )}
    </UI.Provider>
  )
}
