# Working notes: Chariot of the Self

Read this first. It is the shared memory for every thread and agent working on
this project. Update it when you make a decision or finish a piece of work.

## The concept

A learning tool that reads the human and the world through the chariot metaphor
of the Katha Upanishad (1.3.3–7). The rider is the Self (Atman). The chariot is
the body, the charioteer the intellect (Buddhi), the reins the mind (Manas), the
horses the senses (Indriyas), the road the objects of experience (Vishaya), the
sun on the horizon liberation (Moksha), the wheels the loop of Samsara, and the
whole scene Brahm, the reality that pervades every part. See README.md for
the table and controls.

## Stack

- Static site, no build step. Three.js 0.170.0 loaded from jsDelivr via an
  importmap in `index.html`. ES modules, so it must be served over HTTP, not
  opened as `file://`. Run `python3 -m http.server 8001` and open
  `http://localhost:8001/`.
- Live site: GitHub Pages from `main` (`/`, legacy). Repo is public.

## Files

- `index.html`: markup, lesson card, tour caption.
- `js/scene.js`: the 3D scene. `VIEWS` holds camera positions per lesson.
  `createScene` builds everything. The `frame` loop runs the animation and the
  Brahm zoom.
- `js/app.js`: UI and tour. `openLesson`, `setBrahman`, `setCosmos`,
  `tickProgress`.
- `js/dock.js`: the bottom arc bar. `fitDock` sets `--dock-scale`. Progress is
  drawn by `setDockProgress`.
- `js/content.js`: lesson text. `js/tour-script.js`: tour narration.
- `css/styles.css`: base and phone layout (`@media (max-width: 760px)`).
  `css/dock.css`: the bar and round buttons.
- `js/track.js`: visit and journey telemetry client. `api/track.js`, `api/stats.js`: telemetry write and read.
- `audio/`: background music.

## Decisions so far

- Phone bar uses a tighter arc step (5.6 deg, desktop 6.4) and is scaled 1.2x
  the fit size, so the outer cards may run past the edges. Arrows still sit
  off-screen. Set in `js/dock.js` (`fitDock`).
- Phone bar: Atman and Brahm stay at the two ends. The seven between them
  turn when dragged (circular, fade at the edges). Desktop does not move.
- Phone buttons (recentre, sound, language, like, share, controls row) sit 40px
  higher than before, so recentre clears the bar. Recentre is `bottom: 132px`.
- Lesson card on phones is compact, with the title and role on one line.
- Short landscape screens (max-height 500px, e.g. 844x390): the bar is 0.85 of its size
  (`LANDSCAPE_SCALE` in `js/dock.js`), the lesson card sits top-left, the sound, EN and recentre
  buttons stack above the bar, and the "Tap for music" hint sits above the sound button.
- Brahm zoom-out uses 3D only. No photographs. The user's reference images
  are visual guides only.
- Brahm zoom-out: the road world shrinks toward a point and fades. Earth fades
  and grows in. The background goes to near-black. The galaxy is hidden for now.
- Lesson X is dimmed to 0.45 opacity. Lesson has no Previous/Next buttons. The
  bar's arrows and the arrow keys still step through lessons.
- Language: English (default) and Marathi. One toggle button (`#btn-lang`,
  shows EN or MR) sits beside the sound button; on phones it sits above the stack. Interface strings are in `js/i18n.js`, lesson cards in
  `js/content-mr.js` (with the bottom bar names, as `label`), and the choice is saved in localStorage. The tour
  tour narration is English in `audio/tour/` (one file per part) and Marathi in
  `audio/tour-mr/` (ElevenLabs voice Sarasvi M, `eleven_v4`). Begin in Marathi
  plays the stitched `tour-mr-full.mp3`; part starts are `TOUR_MR_STARTS`. Marathi tour
  text (`js/tour-script-mr.js`) is a first draft and needs a native reader.
- Source check: `reference/katha-upanishad-source-notes.md` holds the notes on
  the Katha Upanishad sources (GRETIL Sanskrit, KaU_n.nn = 1.3.n). Lesson
  citations checked: all match except Vishaya, whose "roads" image is not in
  1.3.4 (the verse says pastures). No UI change yet.
- Like button (top right on desktop, above the language button on phones). The shared
  count is served by `api/like.js` (Vercel function), stored in Upstash Redis under the key
  `chariot-likes`. Env vars come from the Upstash integration. Each browser can like once
  (localStorage `chariot-liked`). `js/like.js` calls `/api/like`.
- Share button (right of the like button). Opens the native share sheet (`navigator.share`);
  without it, or if it fails, copies the page link. Each completed share or copy adds one to the
  shared count in `api/share.js` (Upstash key `chariot-shares`). Closing the sheet is not counted.
  The count shows only once `api/share.js` is deployed to the production Vercel project.
- Telemetry (no cookies, no IP stored, off on localhost and with Do Not Track). Client `js/track.js`
  sends to `api/track.js` (POST, text/plain). Counts live in Upstash under `chariot-t:*` keys (UTC days):
  visits, visit-lang, country, uv (HyperLogLog of hashed random ids), active-sec, lesson-taps,
  sound (on/off toggles), journey-start, journey-reached, journey-stopped-at, journey-done, rate.
  Read them with `GET /api/stats?days=30` and `Authorization: Bearer $STATS_TOKEN` (env var on Vercel).
- Reflection (called Comments in the code; between like and share). Panel in `js/comments.js`:
  name and reflection both required, newest first, no anonymous option. Stored by
  `api/comments.js` (Upstash list `chariot-comments`). Limit: 5 posts per IP per 10 minutes.
  No moderation or delete yet. Needs `api/comments.js` deployed to the production Vercel project.
- Commit and push only when asked.

## In progress (local, uncommitted at time of writing)

- Brahm zoom-out in `js/scene.js` and `js/app.js`. Working in the browser.
  Still open: Earth is a small dot at the end, the galaxy is hidden, and the
  return to other lessons takes about 1.6 s, against 6 s for the zoom-out.
- Two files in `images/` (`brahman-earth.webp`, `brahman-galaxy.webp`) were
  overwritten during a photo experiment. Their earlier contents are gone.

## Open questions

- Cast to a TV: web pages cannot open the browser Cast menu or pick a device.
  Only a page's own `<video>`/`<audio>` can use Remote Playback. Offered a text
  note with steps instead. Not confirmed.
- Phone check of the bar on a real device has not been done.
- Remote branch `origin/journey-dock` and a `show-journey-list` branch may
  still exist. Delete them only if asked.

## Working with this repo

- Check the browser at `http://localhost:8001/`. After editing a file, run
  `fetch(path, {cache:'reload'})` and then `location.reload()` to pick it up.
- Use `git status` before you start. Other threads may have uncommitted work.
  Do not revert changes you did not make.
- Commits use the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Keep this file short. Replace stale lines instead of adding new ones.
