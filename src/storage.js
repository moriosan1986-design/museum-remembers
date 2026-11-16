// Settings and progress in localStorage. Every access is wrapped: the game works without storage.

const KEY = 'museum-remembers:v1';

const DEFAULTS = {
  lang: null, // 'en' | 'ja' | null (= follow the browser)
  sound: null, // 'on' | 'off' | null (= not chosen yet)
  volume: 1, // 0 | 1 | 2 (low / mid / high)
  clearedNight: 0, // highest night cleared
  reduceScare: false, // true -> the failure shows only the blackout and the text (no face at the camera)
};

export function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    return { ...DEFAULTS, ...(data && typeof data === 'object' ? data : {}) };
  } catch (e) {
    return { ...DEFAULTS };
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
