# The Museum Remembers

A night-shift horror game: watch the security cameras of a dinosaur museum and report the exhibits that quietly return to the science of the past.

Made for **GitHub Game Off 2026** (theme: **SHIFT**).

- Five nights, each harder than the one before, with a page of the security log at the start of each night.
- 17 old-theory anomalies: exhibits go back to how they were once reconstructed (the Iguanodon has two: the nose horn, and the kangaroo stance).
- Theory archive: fixing an old-theory exhibit opens its card (what was believed, when, and why it changed). Opening all 17 leads to the true ending.
- Two endings, and a true ending beyond them: night 5 ends with a choice about a shape no restoration ever had, then your duty record for the five nights.

## How to play

You are the night guard. The in-game *How to play* is the museum's posted rules, nothing more:

> **Night Security: Rules**
> 1. Watch every camera.
> 2. If an exhibit is wrong, select it and report it.
> 3. Do not leave your post before dawn.

What "wrong" can mean is for you to find out (the security log of each night drops a hint or two).

- A night is 0:00 to 6:00 AM in game time (2 minutes). The side panel counts down to dawn; the game clock is on the camera feed, next to REC.
- Press **Archive photo** (or Space) once to see the room on screen as it should look for 3 seconds and compare. Only 3 per night (back to 3 each night and when a night is played again), so keep it for when you are not sure. Not on CAM 6 / NO SIGNAL / while paused (nothing is used up then); the clock keeps running, you cannot report meanwhile, and switching cameras ends it.
- Click (or tap) a changed exhibit and choose **Report** to set it right.
- A wrong report locks the cameras for 5 seconds while the system verifies.
- An exhibit left changed for too long steps down from its pedestal, then appears in the corridor outside the security room (CAM 6) and comes closer. Report its shadow in the corridor to send it back. If it reaches the door and gets in, the night is lost.
- While CAM 6 is on screen, the figure in the corridor does not move.
- From night 2 the cameras get noisy; from night 3 a camera may lose its signal for a few seconds.
- The title screen and the pause menu have a "Reduce jump scares" setting.
- Sound matters: an anomaly makes a faint creak from the left or right (CAM 1 on the far left … CAM 5 on the far right). Sound on/off and the volume (3 steps) can be changed on the title screen and in the pause menu. With no sound, a tiny waveform mark flashes at the bottom edge of the camera instead.

### Controls

| Action | Keys |
|---|---|
| Previous / next camera | Left Shift / Right Shift, ← / →, A / D |
| Jump to a camera | 1–6, or click the camera list |
| Report | Click / tap an exhibit |
| Archive photo (compare, 3 per night, 3 s each) | Press Space, or click / tap the button |
| Pause | Esc |

On Windows, pressing Shift five times may open the Sticky Keys dialog. If it appears, choose "No", or use the ← → keys.

English and Japanese are supported (switch on the title screen).

### On a phone

Phones are played held sideways (landscape). On a phone (a finger as the pointer and a short screen side under 600 px) the game switches to a touch layout: the same 1280 × 720 screen scaled to fit, with finger-sized buttons (cameras as a 2 × 3 grid, no ◀ ▶), bigger plaques and text, and "tap" instead of "click". Held upright, only a "rotate your phone" notice shows and the night is paused. Where the browser allows it, Start / Begin the shift also go full screen and lock to landscape (not on iPhone Safari or inside the itch.io frame; nothing is shown then).

## Running locally

No build step and no dependencies. Serve the folder with any static server and open `index.html`, for example:

```sh
python -m http.server 8000
# then open http://localhost:8000/
```

(ES modules do not load from `file://`.)

### Debug URL parameters

| Parameter | Effect |
|---|---|
| `?night=N` | Start from night N |
| `?fast=N` | Clock runs N times faster |
| `?seed=N` | Random seed (same seed → same anomalies for the same camera moves) |
| `?anomaly=id` | Spawn that anomaly right away (ids in `data/anomalies.js`) |
| `?lang=en` / `?lang=ja` | Language |
| `?reset` | Clear saved settings and progress |
| `?ending=1` / `?ending=2` / `?ending=true` | Play that ending screen right away, with sample numbers (the save is not changed) |
| `?touch=1` / `?touch=0` | Touch layout (phones held sideways) forced on / off, e.g. to check it on a PC with a phone-sized window |

### Tests

```sh
npm test
```

Runs `scripts/check.js` with plain Node (syntax, i18n keys, data integrity, a headless run of the anomaly engine, clear / fail rules).

## Project layout

- `index.html`, `style.css` — page and styles
- `src/main.js` — screen flow, input, game loop
- `src/night.js` — one night: clock, reports, lock, hint, clear / fail (no DOM)
- `src/anomaly-engine.js` — where and when anomalies appear and how they come down the corridor (no DOM, seeded)
- `src/camera.js` — camera feed and side panel
- `src/screens.js` — title, intro, result, pause, failure sequence
- `src/silhouettes.js` — placeholder art
- `src/threat-art.js` — art of the corridor shadow and the failure (placeholder silhouettes; real art goes in `THREAT_ART`)
- `src/audio.js` — every sound, synthesised with the Web Audio API, and the mapping from night events to sounds (volumes / lengths / pitches are constants at the top of the file)
- `src/i18n.js`, `src/storage.js`, `src/params.js`, `src/rng.js`
- `data/rooms.js`, `data/anomalies.js`, `data/nights.js` — content and tuning

Art: put the file in `assets/` and add its name to `data/art-manifest.js` (`now`: `assets/exhibits/<id>.webp`, `old`: `<id>_old.webp`, `old2`: `<id>_old2.webp` (second old look), `unknown`: `trex_unknown.webp`, `rooms`: `assets/rooms/room_<room>.webp`). Anything not listed falls back to the placeholder silhouette / colours. `npm test` fails if the list and the files do not match. Exhibit positions and sizes are in `data/rooms.js`; the camera colours of the art are CSS variables at the top of `.feed` in `style.css`.

## Credits and AI use

- Design and direction: Rakko & Manabu (ラッコとまなぶ)
- Code: written with Claude (Anthropic) from the author's design notes; reviewed and play-tested by the author
- Art: exhibit models and room backgrounds generated with Google Gemini, then cut out, flipped and converted by hand-written scripts
- Sound: synthesized at run time with the Web Audio API; no recorded samples
- Text (English and Japanese): written with Claude and edited by the author; the theory cards were checked against published sources
- No third-party libraries or assets

## License

- Code: MIT License (see `LICENSE`)
- Artwork (`assets/`, `icon.svg`) and the game's written text (security log, archive cards, endings and other in-game text in `src/i18n.js` and `data/`): © 2026 Rakko & Manabu. All rights reserved. They are in this repository so the game can be built and studied; please do not reuse or redistribute them.

You are welcome to read the code, learn from it and reuse it under the MIT terms.
