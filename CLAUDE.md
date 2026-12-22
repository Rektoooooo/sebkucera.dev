# sebkucera.dev

Personal portfolio, live at https://sebthe.dev. The current site is a React + Vite app in `site/` that looks like a Mac lock screen unlocking into a Mac desktop with an App Store window. Many old demo folders sit at the repo root.

## Build / run / test
- Dev server: `cd site && npm install && npm run dev` (http://localhost:5173).
- Build only: `cd site && npm run build` (output in `site/dist/`, git-ignored).
- Snapshot live data: `cd site && npm run data` (`scripts/github-activity.mjs` and `scripts/releases.mjs`).
- Publish prep: `cd site && npm run deploy` runs data, build, then `deploy.sh`, which copies `index.html`, `favicon.svg`, `assets/` and `img/` from `site/dist/` into the repo root (the folder Pages serves) and prunes old hashed `assets/*.js|css`.
- No tests or linter. Before calling a change done: `npm run build` in `site/`, then check the dev server at 1000px, 1440px and 375px.
- The root `package.json` (Tailwind, three.js) belongs to an older version of the site.

## Stack and skills
React 19, Vite 7, plain CSS (`site/src/index.css`), no UI libraries; always light mode. Content lives in `site/src/content.js` (`APPS`, `DISCOVER`, `NOTIFICATIONS`, `DOCK`, `ME`, `ABOUT`, `STACK`, ...). A new app needs a 256×256 icon `site/public/img/apps/<id>.webp`, screenshots `site/public/img/shots/<id>-<n>.webp` (phones ~560px wide; Mac apps get 1600×1000 App Store-style shots made with `site/screenshot-kit/`, see its README), an `APPS` entry and its id in `DISCOVER`; details in `HOW-TO-EDIT.md`. Link preview: `site/public/img/og.jpg` (1200×628).
Skills: `frontend-design`, `vercel-react-best-practices`, `web-design-guidelines`, `visual-verify`; `seo` and the `seo-*` skills for marketing work.

## Deploy
GitHub Pages serves the `main` branch root (legacy mode, `.nojekyll`). Publishing is `git pull`, `cd site && npm run deploy`, then commit and push the root changes. `.github/workflows/refresh-site-data.yml` runs nightly (21:40 UTC) and on dispatch: it runs `npm run deploy` and, if anything changed, commits and pushes straight to `main`, so always `git pull` first. Pushing to `main` publishes the site: ask the owner first.

## Gotchas
- Every committed file is public at `sebthe.dev/<path>`, including this file and everything under `tasks/` and `.handoffs/`. Never commit secrets or private notes. `HOW-TO-EDIT.md` says `git add .`; stage paths one by one instead, because the root also holds untracked tool folders and other sessions' work.
- Edit `site/src/`, never the root `index.html`, `assets/` or `img/`: they are build output, overwritten by `deploy` and the nightly workflow.
- Leave the legacy root folders alone (`studio/`, `trefa/`, `habitowl/`, `minecraft-server/`, old demos); `deploy.sh` does too. `react-src/` is the archived previous source.
- `<img width height>` beats CSS `aspect-ratio`: when CSS sets only one dimension, also set `height: auto`. Use unique or prefixed class names; short ones like `.mac` and `.discover` collided across components.
- A new app shows up in Discover, its app page, the Dock, Spotlight, the sidebar's What's new and the About timeline: check all of them. Lists that grow per app need a layout that scales, not "width / N".
- An element with `overflow-x: auto` also clips y: pad it for rings and shadows at its edges.
- From 900px up the page only scrolls to unlock: the desktop is fixed and `.content` (inside `.window`) is the scroller. Phones scroll the page. Use `contentBox()` / `isDesktop()` from `useUnlock.js`, never `window.scrollY` alone.
- Clawd Island is a floating Dynamic Island pill on the site (`Island.jsx`), never a notch.
- The sideways timeline (`Milestones.jsx`) freezes the page and turns the wheel into sideways scroll; test it with real wheel input, not `scrollTo`.
- The big-card section keeps a fixed number of cards: extra apps become App Store rows, and swapping a big card needs the owner's OK.
- `npm run data` keeps the old snapshot when `gh` or the network is down; `releases.mjs` needs `repo` or `appStoreId` in `content.js`.
