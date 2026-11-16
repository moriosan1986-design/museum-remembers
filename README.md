# The Museum Remembers

A night-shift horror game: watch the security cameras of a dinosaur museum and report the exhibits that quietly return to the science of the past.

Made for **GitHub Game Off 2026** (theme: **SHIFT**).

> Work in progress — placeholder art (silhouettes), no sound yet. Night 1 is playable from start to finish.

## How to play

You are the night guard. Survive from 0:00 to 6:00 AM (3 minutes).

- While you are not looking at a camera, exhibits in that room change: an old-theory pose, a mirrored model, a missing or extra exhibit, a wrong plaque, lights out…
- Click (or tap) a changed exhibit and choose **Report** to set it right.
- A wrong report locks the cameras for 5 seconds while the system verifies.
- If three anomalies stay unresolved for 20 seconds, the signal is lost.

### Controls

| Action | Keys |
|---|---|
| Previous / next camera | Left Shift / Right Shift, ← / →, A / D |
| Jump to a camera | 1–6, or click the camera list |
| Report | Click / tap an exhibit |
| Pause | Esc |

On Windows, pressing Shift five times may open the Sticky Keys dialog. If it appears, choose "No", or use the ← → keys.

English and Japanese are supported (switch on the title screen).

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

### Tests

```sh
npm test
```

Runs `scripts/check.js` with plain Node (syntax, i18n keys, data integrity, a headless run of the anomaly engine, clear / fail rules).

## Project layout

- `index.html`, `style.css` — page and styles
- `src/main.js` — screen flow, input, game loop
- `src/night.js` — one night: clock, reports, lock, hint, clear / fail (no DOM)
- `src/anomaly-engine.js` — where and when anomalies appear (no DOM, seeded)
- `src/camera.js` — camera feed and side panel
- `src/screens.js` — title, intro, result, pause
- `src/silhouettes.js` — placeholder art
- `src/i18n.js`, `src/storage.js`, `src/params.js`, `src/rng.js`
- `data/rooms.js`, `data/anomalies.js`, `data/nights.js` — content and tuning

Real art can replace a silhouette by setting `image: true` on an exhibit in `data/rooms.js` and adding `assets/exhibits/<id>.webp` (and `<id>_old.webp` for its old look).

## Use of AI

- Code: written with AI assistance.
- Art:
- Sound:
