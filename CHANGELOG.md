# Changelog

## 2.0.0-find (22 December 2026): Find Leokadia, Poland scene

- **New Explore tab with Find Leokadia.** One big, busy Polish market square to drag and zoom around: 15 things to find plus Leokadia in her yellow coat, funny surprises, a hint button and a picture list. Progress is saved. The other nine places show as "coming soon" until the Poland scene is approved.
- Tom's English voice covers every line. The Polish lines use the device's own voice until Marta has checked them (`docs/FIND_POLISH_FOR_MARTA.md`).
- Fixed: on upright tablets the Poland button was pushed off the top of the page menu, and the find list was cut off at the bottom. Fingers can't scroll the play area, so neither could be reached. Both now fit on every screen size.
- Fixed: the "start this page again" button was a black circle; it now shows its arrow and fills a ring while held.
- Round buttons are never smaller than 48 px on small phones.
- Tests: `npm run test:find` checks that everything is on screen and nothing overlaps or is cut off. The touch and layout tests cover the new screens, and can be run in parts (`--shard=1/3`, or by screen size).
## 2.0.0-stage2a (22 December 2026): new look begins

- **Intro: "Leokadia · Pokój zabaw · Play Room".** After the first tap the room glows, ten 3D toys spin in and settle around her name, the letters drop in one by one with a rising scale, and an original blonde Leokadia pops up, waves and blinks; then the room opens onto Home. The full version (about 6 s) plays on the first start of each day, and a 2 s version after that. One tap skips it. Separate layouts for landscape and portrait. Test: `node tests/intro.ts` (screenshots at four moments).
- **3D pictures.** All 82 Twemoji pictures replaced with Microsoft Fluent Emoji 3D (MIT), plus 10 new ones for badges and celebrations (trophy, medals, party popper, sparkles…). Each is a 256 px WebP; all 94 together come to 533 KB, and they are cached for offline use. Family is now "people hugging" (Fluent has no 3D family). The old Twemoji files are in `legacy/twemoji`.
- **Motion:** GSAP 3 (standard no-charge licence) added.
- `check-content` now also checks every picture code written in the source.
- Library plan: added **Sentences** (build a sentence, picture → sentence, fix it, who/what/where, switch language; 5 levels) and the intro.

## 2.0.0-stage1 (21 December 2026): project and PWA shell

The single-file demo is now a Vite + TypeScript project. All 15 activities, the sticker book, family photos and "record our voices" are ported; they look and behave as before (same screens, same words, same voice clips).

### Structure
- Plain DOM + TypeScript (no framework, small and fast for the TV browser). One module per activity in `src/activities/<tab>/`. Shared core in `src/core/`: voice director, audio bus, touch guard, `fitGrid` layout, screen/activity scaffold, effects, storage.
- Words live in `src/content/content.ts` (a line-for-line port of `content.py`; `npm run check-content` proves every line still matches the clip it was made from). `voice/gen.py` reads them through `scripts/export-lines.ts`.
- The voice director is unchanged in behaviour: `say()` resolves when the audio really ends, and game flow awaits it.
- Voice clips are now one file per line (`public/audio/piper/<lang>/<key>.mp3`, 452 clips, 2.8 MB) instead of one 3.8 MB JSON pack. Each screen decodes only what it needs, before it appears.
- Pictures are bundled and decoded at start-up, so nothing pops in. Fonts (Fredoka, Nunito, with Polish characters) are bundled, not loaded from Google: no network requests at all.

### PWA
- Web app manifest: "Leokadia's Playroom", full screen, any orientation, theme colours, icons 192/512 plus maskable, Apple touch icon.
- Service worker (vite-plugin-pwa / Workbox) precaches the app, all pictures, fonts and all 452 voice clips (946 files, 3.4 MB), so it works fully offline after the first visit. The cache is versioned. A new version waits until a grown-up taps **Update now** in the grown-ups' corner, so a game is never interrupted.
- The app asks the browser to protect its storage from automatic clean-up.
- GitHub Actions workflow: build → layout, touch and offline tests → publish to GitHub Pages.

### Toddler-proof touch (new)
- Taps count on **release**, only if the finger didn't move far and the press was under 2.5 s. Each control ignores repeat taps for 0.32 s (0.18 s for the train's passenger button, which is meant to be tapped quickly).
- **Quiet moment:** when a screen or overlay appears or closes, taps are ignored until she has paused for 0.35 s (each new touch in that time extends it), and so is any touch that began before the change. Without this, drumming on one spot opened a game, then tapped the card that appeared under her finger, then the picture that opened (found by the touch test).
- Palms (large contact area) are ignored. While 3 or more fingers are down, every touch is ignored until all have lifted. Painting stops when a palm lands.
- Zoom is blocked (viewport, `touch-action`, Safari gesture events, ctrl+wheel, ctrl+plus/minus). So are page scrolling, pull-to-refresh, overscroll bounce, text selection, long-press menus, picture dragging and iOS callouts.
- Back and swipe-back stay in the app (history trap).
- **Home inside activities is now press-and-hold** (0.9 s, with a ring that fills). A quick tap just flashes the ring. The gear (grown-ups' corner), "keep playing" after a break and "clear painting" were already holds.
- Full screen and a screen wake lock are requested on the first tap, where the browser allows.

### Grown-ups' corner
- **Backup**: save one file with all family photos and recordings, and open it on another device. Opening merges and never deletes. On phones it uses the share sheet.
- **This app**: offline status, storage protection and version. The "Update ready" banner appears here only.
- Credits list.
- Recordings are now kept on the device only. The old "kept with the link" mode only worked inside the Claude artifact.

### Fixes
- Train: the engine's number badge was cut off at the top of the platform (visible in the old screenshots). The audit now checks badges and number tags too.
- Sound: voice and effects now go through a master limiter, and effects sit lower than the voice.
- Family photos are kept at up to 720 px (was 560 px), which looks sharper on the 27" screen.

### Voice tools (prepared for stage 2)
- `voice/.venv` (Python 3.11, Chatterbox Multilingual 0.1.7, CPU torch 2.6) and `voice/.venv-neutts` (neutts + neutts-nano-polish, CPU torch 2.8), with espeak-ng 1.52 unpacked locally. Both models are cached.
- `voice/gen.py` / `voice\gen.cmd`: one command clones and generates every line. Details in `voice/README.md`.
