# Screenshot kit (Mac apps)

The App Store-style gallery shots for the Mac apps (Airflow, Bow, Clawd Island, Juice, CC Settings,
StayAwake) are made here, not captured by hand. `kit.html` draws each one as a 1000×625 frame (16:10): a
Mac desktop with a wallpaper, a menu bar and a headline, around a real capture from the app's own repo
or website (`~/Developer/<app>/…`).

Rules the kit keeps:

- The app's UI is the capture as it is: never redrawn, never given window controls it didn't have.
- A capture is never shown larger than its pixels. Frames render at 2×, so a capture can be at most half
  its pixel width in CSS px (the render stops with "UPSCALED" if one is).
- Headlines only say what the app's README or website says.
- Menu bar apps open from their own menu bar item. Clawd Island is a Dynamic Island: it floats just
  below the top edge, over the camera, never attached to it like a notch.

## iPhone apps

`phones.html` makes the posters for ShadowLift, Nyoodle, MyHabitOwl and MealPrepAI (`.poster`, 420×912, converted to
840×1824) and the bare transparent phones for the cards on Today (`.cut`, screenshot with
`omitBackground: true`, into `../public/img/ios/`). DrivePass uses its own App Store posters.

## Remaking the shots

1. Edit `SHOTS` in `kit.html` (a new capture, a headline, a crop).
2. Render every `.frame` with Playwright at `deviceScaleFactor: 2` and a 1000×625 viewport, by id,
   into `out/<id>.png` (git-ignored). Wait for every image to decode and stop if one is broken.
3. Convert: `cwebp -q 84 -resize 1600 1000 out/<id>.png -o ../public/img/shots/<id>.webp`
4. In `src/content.js` the app uses `shotsKind: 'mac'` and `shots('<id>', <count>, MAC)`.
5. When an app ends up with fewer shots, delete the extra files in both `site/public/img/shots/` and
   the root `img/shots/`: `npm run deploy` copies images but never removes old ones.

`bbox.swift` prints where the content sits in a capture (for crops):
`swift bbox.swift <image> dark|light <threshold 0-255>`.

An app that isn't cloned on this Mac (Hog) has its captures downloaded from its GitHub repo into
`sources/<app>/` (git-ignored), e.g.
`gh api repos/Rektoooooo/Hog/contents/docs/panel.png -H "Accept: application/vnd.github.raw" > sources/hog/panel.png`.

`flatten-icon.swift` turns a 1024px macOS icon into the full-bleed square the site uses:
`swift flatten-icon.swift icon-1024.png out/<id>-icon.png`, then
`cwebp -q 90 -resize 256 256 out/<id>-icon.png -o ../public/img/apps/<id>.webp`.
