# How to edit sebthe.dev

(The repo is still called `sebkucera.dev`; the site moved to **sebthe.dev** on 2026-10-28.
The domain is set by the `CNAME` file in the repo root.)

The root site is a React + Vite app that lives in **`site/`**. Plain CSS, no UI libraries.
(The previous version's source is archived in `react-src/` — no longer used.)

## The idea

You land on a Mac lock screen ("Sebastian" is the clock) over a drawn Prague morning. Scrolling types the
password and unlocks it into a Mac desktop: an App Store window that scrolls on its own (drag it, close it
to the Dock, zoom it), widgets, a Dock, and a menu bar where the menu bar apps really open. Clawd Island is
the floating pill at the top; click it and it grows. Every app has its own page at `#/app/<id>`; the real
link (App Store, GitHub, website) only sits behind its blue button. Phones get the iPhone version: "Swipe up
to open", Today and a tab bar. The site is always light mode.

## Edit content

Everything you'd want to change lives in one file: **`site/src/content.js`**.

- `APPS` — one entry per app: name, subtitle, icon, the blue button (`action`), the facts
  strip, screenshots, description, highlights and the Information table.
- `DISCOVER` — which apps go where on the Discover page (featured, App Store, Mac, More, Websites).
- `NOTIFICATIONS` — the three lock-screen notifications.
- `DOCK` — the apps in the Mac Dock (`null` draws a divider).
- `STORIES` — the big cards on Today: headline and the real captures they show (images in
  `site/public/img/mac/`; each card's colours and image position are in `index.css` under "stories").
- `MENU_APPS`, `JUICE_PANEL` — the menu bar apps that open from the site's menu bar, with a capture of each panel.
- `TINTS` — the colour each app page opens in.
- `ME`, `ABOUT`, `FACTS`, `STACK`, `LINKS` — your name, pitch, bio, quick facts, tools and links.
- `SERVICES`, `HIRE` — "What I do" and the "Need an app or a website for your business?" card.
- `SYSTEM_INFO`, `SPOTLIGHT_JOKES` — the easter eggs below.

To add an app: put a 256×256 icon in `site/public/img/apps/<id>.webp`, screenshots in
`site/public/img/shots/<id>-<n>.webp` (phones ~560px wide; Mac apps get 1600×1000 App Store-style shots
made with `site/screenshot-kit/`, see its README), then add
an entry to `APPS` and list its id in `DISCOVER`. An optional `secondary: { label, href }` adds
a grey second button next to the blue one (Bow's "Website").

To add a client website: copy one of the `kind: 'client'` entries (trefa, b24, localcoder). `site` is
the domain shown in the little Safari window, and its first screenshot is the page in that window.
Then add its id to `DISCOVER.websites`. Client pages say "Built by Sebastian Kučera" and only
link to other client work. Your own sites can sit in Websites too (Home Row does): give the app a
`site` and list its id there, without `kind: 'client'`.

The link preview (what iMessage, WhatsApp, Slack and X show) is `site/public/img/og.jpg`: the lock
screen at 1200×628, set in `site/index.html`. It's a screenshot, so retake it if the hero changes
a lot. Apps cache previews, so a link that was already shared keeps its old picture for a while.

Layouts live in `site/src/components/`, the unlock animation in `site/src/hooks/useUnlock.js`
plus the `--p` variables at the top of `site/src/index.css`. How much scrolling the unlock takes is
`--unlock-extra` there (one screen plus this; 100vh on a Mac, 80vh on phones).

The lock screen's weather widget is live: visitors' browsers ask Open-Meteo (free, no key) for
Prague's current weather, cached for 15 minutes. If it can't be reached the widget just stays hidden.

## Live data (refreshed every night and on every deploy)

`npm run data` (also run by `npm run deploy`) takes two snapshots into `site/src/data/`. If a source
can't be reached, the previous snapshot is kept, so a deploy never fails because of it.

- `releases.json` — each app's latest version, date and release summary for the "What's New"
  sections, the About timeline and the sidebar's "What's new" card, which always shows the newest
  release across all your apps (its text is the first paragraph of the GitHub release notes).
  Apps with `repo` in `content.js` use their GitHub releases; apps with `appStoreId` use Apple's
  public lookup API.
- `github.json` — the contribution grid (see below).

## GitHub activity card

The contribution grid and stats come from `site/src/data/github.json`, a snapshot taken by
`site/scripts/github-activity.mjs`. The grid is read from your public GitHub profile, so it shows
exactly what visitors see there — work in private repos only counts if **Contribution settings →
Private contributions** is switched on (on your GitHub profile). Repo stats use the GitHub CLI
(`gh auth login`). `npm run deploy`
refreshes it automatically; `npm run data` refreshes it on its own. If `gh` isn't available the
old snapshot is kept, so a deploy never fails because of it.

**Nightly refresh:** the GitHub Action `.github/workflows/refresh-site-data.yml` runs the same
deploy every night (~22:40 Prague time) and pushes a small "Refresh GitHub card and release info"
commit to `main` when something changed. So **`git pull` before you push** your own changes. To
refresh right now: GitHub → Actions → Refresh site data → Run workflow.

## Preview locally

```bash
cd site
npm install     # first time only
npm run dev     # open http://localhost:5173
```

## Publish

```bash
git pull         # the nightly refresh may have pushed since you last pulled
cd site
npm run deploy   # builds and copies the output to the repo root
cd ..
git add site index.html favicon.svg assets img   # stage only the site, never `git add .`
git status       # check nothing else is staged
git commit -m "Update site" && git push
```

Every committed file is public at `sebthe.dev/<path>`, so never commit notes, secrets or tool folders.

GitHub Pages serves the repo root directly — `deploy` copies `index.html`,
`assets/`, `img/`, and `favicon.svg` there and prunes old hashed bundles.
Every other top-level folder (`/habitowl`, `/trefa`, `/studio`, `/minecraft-server`, old demos…)
is a separate page and is never touched.

## Easter eggs (yes, they're intentional)

- The hidden game, Nothing but NAND (`NAND` in `content.js`): the Chip row in About This Developer, the lit window
  in the castle on the wallpaper, or Spotlight → "nand". It frames the live nand.sebthe.dev. To test another
  copy: `VITE_NAND_URL=http://localhost:4173/ npm run dev`
- Click the logo in the menu bar → About This Developer (a draggable "About This Mac"), Sleep, Lock Screen
- ⌘K (or /) → Spotlight: jump to any app or section; try "coffee", "password", "sudo hire"
- The Battery and Wi-Fi menus in the menu bar
- Click your avatar (header, About card or sidebar) → About This Developer
- Konami code (↑ ↑ ↓ ↓ ← → ← → B A) → confetti and a Mac notification
- The footer's "Lock Screen" button scrolls back up and locks the Mac again
- Open the browser console for a greeting
