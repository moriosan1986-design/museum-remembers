// Debug URL parameters: ?night=N ?fast=N ?seed=N ?anomaly=id ?lang=en|ja ?reset ?ending=1|2|true ?touch=1|0

// Phones held sideways get the touch layout: a coarse pointer (a finger) and a short side under this (CSS px)
export const TOUCH_SHORT_SIDE = 600;

// Touch layout on? force: ?touch (true / false / null), coarse: (pointer: coarse) matches, width / height: the screen
export function touchMode(force, { coarse = false, width = 0, height = 0 } = {}) {
  if (force === true || force === false) return force;
  return !!coarse && Math.min(width, height) < TOUCH_SHORT_SIDE;
}

// Held upright in the touch layout: the game is covered by "rotate your phone" (there is no portrait layout)
export function portraitBlocked(touch, { width = 0, height = 0 } = {}) {
  return !!touch && height > width;
}

// The night stops (as the pause) while the phone is upright: on the monitor, playing, not paused yet
export function pauseForPortrait({ blocked, screen, paused }) {
  return !!blocked && screen === 'monitor' && !paused;
}

export function parseParams(search) {
  const p = new URLSearchParams(search || '');
  const int = (k) => {
    if (!p.has(k)) return null;
    const v = Math.floor(Number(p.get(k)));
    return Number.isFinite(v) ? v : null;
  };
  const night = int('night');
  const seed = int('seed');
  const fastRaw = p.has('fast') ? Number(p.get('fast')) : NaN;
  const lang = p.get('lang');
  const endingRaw = p.get('ending');
  const ending = endingRaw === '1' ? 'restore' : endingRaw === '2' ? 'keep' : endingRaw === 'true' ? 'true' : null;
  const touchRaw = p.get('touch');
  return {
    touch: touchRaw === '1' ? true : touchRaw === '0' ? false : null, // ?touch=1 / 0: touch layout forced on / off
    ending, // ?ending=1 | 2 | true -> 'restore' | 'keep' | 'true': play that ending right away (save untouched)
    night: night !== null && night >= 1 ? night : null,
    fast: Number.isFinite(fastRaw) && fastRaw > 0 ? Math.min(100, fastRaw) : 1,
    seed: seed !== null && seed > 0 ? seed : null,
    anomaly: p.get('anomaly') || null,
    lang: lang === 'en' || lang === 'ja' ? lang : null,
    reset: p.has('reset'),
  };
}
