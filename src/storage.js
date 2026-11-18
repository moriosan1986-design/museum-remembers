// Settings and progress in localStorage. Every access is wrapped: the game works without storage.

const KEY = 'museum-remembers:v1';

const DEFAULTS = {
  lang: null, // 'en' | 'ja' | null (= follow the browser)
  sound: null, // 'on' | 'off' | null (= not chosen yet)
  volume: 1, // 0 | 1 | 2 (low / mid / high)
  clearedNight: 0, // highest night cleared
  reduceScare: false, // true -> the failure shows only the blackout and the text (no face at the camera)
  cards: [], // archive card ids opened, in the order they opened (data/archive.js)
  seenTheory: [], // theory anomaly ids that appeared in a cleared night (unseen ones come first)
  seenPlain: [], // plain anomaly ids that appeared in a cleared night (unseen ones come first)
  endings: [], // endings seen: 'restore' | 'keep'
  trueEnding: false, // true once R's last entry has been shown (it stays in the archive)
  foundPlaque: false, // true once the guard's plaque (night 5, Prep Lab) has been reported: a line in the duty record
  logsRead: [], // nights whose security log page has been shown (the night was started): readable in the archive
  // Per night (key: night number): the numbers of the last clear { found, missed, falseReports, archiveUses }
  // and fails (nights lost, added up). Saves from before this field have no numbers: shown as "—".
  // (Saves from before the photo had a number of uses keep archiveSeconds instead of archiveUses: that row is "—".)
  nightStats: {},
};

// The numbers kept for each cleared night (the last clear wins)
export const NIGHT_STAT_KEYS = ['found', 'missed', 'falseReports', 'archiveUses'];
// Without these the whole duty record is "—"; archiveUses alone missing makes only its own row "—"
const CORE_STAT_KEYS = ['found', 'missed', 'falseReports'];

const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

function nightEntry(saved, n) {
  if (!isPlainObject(saved.nightStats)) saved.nightStats = {};
  if (!isPlainObject(saved.nightStats[n])) saved.nightStats[n] = {};
  return saved.nightStats[n];
}

// A cleared night: its numbers replace the ones of an earlier clear; the fails are kept.
// r: { found, missed, falseReports, archiveUses }
export function recordClear(saved, n, r) {
  const e = nightEntry(saved, n);
  for (const k of NIGHT_STAT_KEYS) e[k] = Math.max(0, Number(r && r[k]) || 0);
  delete e.archiveSeconds; // the number of the earlier version, replaced by archiveUses
}

// A lost night: one more fail (the night is played again)
export function recordFail(saved, n) {
  const e = nightEntry(saved, n);
  e.fails = (Number(e.fails) || 0) + 1;
}

// Totals of nights 1..lastNight for the duty record after night 5:
// { found, missed, falseReports, retries, archiveUses }.
// When any night has no numbers (a save from an older version), every total is null ("—"):
// a sum over some of the nights would look like the whole shift.
// When only the photo uses are missing in some night (it kept seconds then), archiveUses alone is null.
export function dutyTotals(saved, lastNight) {
  const stats = isPlainObject(saved && saved.nightStats) ? saved.nightStats : {};
  const out = { found: 0, missed: 0, falseReports: 0, retries: 0, archiveUses: 0 };
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  for (let n = 1; n <= lastNight; n++) {
    const e = stats[n];
    const ok = isPlainObject(e) && CORE_STAT_KEYS.every((k) => isNum(e[k]));
    if (!ok) return { found: null, missed: null, falseReports: null, retries: null, archiveUses: null };
    for (const k of CORE_STAT_KEYS) out[k] += e[k];
    if (out.archiveUses !== null) out.archiveUses = isNum(e.archiveUses) ? out.archiveUses + e.archiveUses : null;
    out.retries += Number(e.fails) || 0;
  }
  return out;
}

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

// The first run: night lastNight never cleared and no ending seen. Then an anomaly shown once never comes again
// (src/anomaly-engine.js firstRun). ?reset clears the save, so it is the first run again.
export function firstRun(saved, lastNight) {
  const s = saved || {};
  const endings = Array.isArray(s.endings) ? s.endings : [];
  return (Number(s.clearedNight) || 0) < lastNight && endings.length === 0;
}

// Can the archive show night n's security log? Once its page has been shown (logsRead), or the night has been
// cleared (a cleared night was started, so its page was shown: saves from before logsRead keep what they read).
export function logReadable(saved, n) {
  const s = saved || {};
  const read = Array.isArray(s.logsRead) ? s.logsRead : [];
  return read.includes(n) || n <= (Number(s.clearedNight) || 0);
}

// Defaults with fresh lists / objects (never shared with DEFAULTS)
function defaults() {
  const d = { ...DEFAULTS };
  for (const [k, v] of Object.entries(d)) {
    if (Array.isArray(v)) d[k] = [];
    else if (isPlainObject(v)) d[k] = {};
  }
  return d;
}

// Saved data (or anything else) -> a complete save: missing or broken fields get their defaults
export function normalize(data) {
  const out = { ...defaults(), ...(data && typeof data === 'object' ? data : {}) };
  for (const [k, v] of Object.entries(DEFAULTS)) {
    if (Array.isArray(v) && !Array.isArray(out[k])) out[k] = [];
    if (isPlainObject(v) && !isPlainObject(out[k])) out[k] = {};
  }
  out.trueEnding = out.trueEnding === true;
  out.foundPlaque = out.foundPlaque === true;
  return out;
}

export function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    return normalize(raw ? JSON.parse(raw) : null);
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
