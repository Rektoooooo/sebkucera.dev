import { useEffect } from 'react'

export const DESKTOP = '(min-width: 900px)'
export const isDesktop = () => matchMedia(DESKTOP).matches
const W_START = 0.34 // where the window starts rising; keep in sync with --w in index.css

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// What scrolls once unlocked: the App Store window's own content on a Mac, the page on a phone.
export const contentBox = () => document.querySelector('.content')

// Scroll distance over which the Mac unlocks. On a Mac that's all the scrolling the page has (the desktop
// is fixed); on a phone it ends when the App Store sheet reaches the top.
export function unlockDistance() {
  if (isDesktop()) return Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  return Math.max(1, document.querySelector('.window')?.offsetTop ?? 1)
}

export function scrollToUnlocked({ smooth = true } = {}) {
  window.scrollTo({ top: unlockDistance(), behavior: smooth && !prefersStill() ? 'smooth' : 'instant' })
}

export function scrollToLock() {
  window.scrollTo({ top: 0, behavior: prefersStill() ? 'instant' : 'smooth' })
}

// Drives the lock screen → desktop transition. Writes --p (0 → 1) on <html>, which the CSS turns into
// every stage of the animation, plus a few state classes.
export function useUnlock() {
  useEffect(() => {
    const root = document.documentElement
    const win = document.querySelector('.window')
    let queued = false
    let lastY = window.scrollY
    let down = true
    let idle = 0

    // A Mac is never left half unlocked: once scrolling stops, finish the way it was going.
    const finish = () => {
      if (!isDesktop()) return
      const p = window.scrollY / unlockDistance()
      if (p <= 0.005 || p >= 0.995) return
      if (down ? p > 0.1 : p > 0.9) scrollToUnlocked()
      else scrollToLock()
    }

    const update = () => {
      queued = false
      const desk = isDesktop()
      const still = prefersStill()
      const d = unlockDistance()
      const y = window.scrollY
      const p = Math.min(1, Math.max(0, y / d))
      root.style.setProperty('--p', p.toFixed(4))
      // Phones: pin the sheet while it unlocks, so it rises from below the fold however far the page has
      // scrolled, then hand over to normal scrolling at p = 1. (On a Mac the window is fixed anyway.)
      const w = Math.min(1, Math.max(0, (p - W_START) / (1 - W_START)))
      const pinned = (1 - w) * window.innerHeight - (d - y)
      win.style.setProperty('--wy', desk || p >= 1 || still ? '0px' : `${pinned.toFixed(1)}px`)
      root.classList.toggle('rising', p > W_START - 0.02)
      root.classList.toggle('chrome', (still && !desk) || p > 0.6) // menu bar, Dock and tab bar are on screen
      root.classList.toggle('released', p > 0.42) // lock screen fully faded: let clicks through
      root.classList.toggle('unlocked', p > 0.7)
      root.classList.toggle('settled', p > 0.995)
    }
    const queue = () => {
      if (window.scrollY !== lastY) down = window.scrollY > lastY
      lastY = window.scrollY
      clearTimeout(idle)
      idle = setTimeout(finish, 180)
      if (!queued) {
        queued = true
        requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      clearTimeout(idle)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])

  // On a Mac, scrolling over the wallpaper, widgets or Dock scrolls the window too. At the very top,
  // scrolling up is left to the page, which locks the Mac again.
  useEffect(() => {
    const onWheel = (e) => {
      if (e.defaultPrevented || e.ctrlKey || !isDesktop() || !document.documentElement.classList.contains('settled')) return
      if (e.target.closest?.('.content, .dd-menu, .ql, [role="dialog"]')) return
      const box = contentBox()
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
      if (!box || (dy < 0 && box.scrollTop <= 0)) return
      e.preventDefault()
      box.scrollBy({ top: dy, behavior: 'instant' })
    }
    const onKey = (e) => {
      if (e.target !== document.body || e.metaKey || e.ctrlKey || !isDesktop() || !document.documentElement.classList.contains('settled')) return
      const box = contentBox()
      const page = box.clientHeight * 0.85
      const by = { ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page }[e.key]
      if (!by || (by < 0 && box.scrollTop <= 0)) return
      e.preventDefault()
      box.scrollBy({ top: by })
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
}
