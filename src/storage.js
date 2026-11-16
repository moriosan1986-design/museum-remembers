// Settings and progress in localStorage. Every access is wrapped: the game works without storage.

const KEY = 'museum-remembers:v1';

const DEFAULTS = {
  lang: null, // 'en' | 'ja' | null (= follow the browser)
  sound: null, // 'on' | 'off' | null (= not chosen yet)
  volume: 1, // 0 | 1 | 2 (low / mid / high)
  clearedNight: 0, // highest night cleared
  reduceScare: false, // true -> the failure shows only the blackout and the text (no face at the camera)
  cards: [], // archive card ids opened, in the order they opened (data/archive.js)
  seenTheory: [], // theory anomaly ids that have appeared in any night (unseen ones come first)
  endings: [], // endings seen: 'restore' | 'keep'
};

// Adds id to the list field if it is new. Returns true when it was added.
export function addUnique(saved, field, id) {
  if (!Array.isArray(saved[field])) saved[field] = [];
  if (saved[field].includes(id)) return false;
  saved[field].push(id);
  return true;
}

// Nights the title screen lets you pick: 1 .. (highest cleared + 1), at most lastNight
export function openNights(clearedNight, lastNight) {
  const top = Math.max(1, Math.min(lastNight, (Number(clearedNight) || 0) + 1));
  return Array.from({ length: top }, (_, i) => i + 1);
}

// Defaults with fresh lists (never shared with DEFAULTS)
function defaults() {
  const d = { ...DEFAULTS };
  for (const [k, v] of Object.entries(d)) if (Array.isArray(v)) d[k] = [];
  return d;
}

export function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    const out = { ...defaults(), ...(data && typeof data === 'object' ? data : {}) };
    for (const [k, v] of Object.entries(DEFAULTS)) if (Array.isArray(v) && !Array.isArray(out[k])) out[k] = [];
    return out;
  } catch (e) {
    return defaults();
  }
}

export function save(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function clear() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (e) {
    // ignore
  }
}
