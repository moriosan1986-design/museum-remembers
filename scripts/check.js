// npm test — node only, no dependencies.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

import { rooms } from '../data/rooms.js';
import { anomalies, oldVariant, MARK, MARK_TYPES, occupies, clash } from '../data/anomalies.js';
import { nights, nightConfig, NIGHT_SECONDS, LAST_NIGHT, ANOMALY_TYPES, NEW_TYPES } from '../data/nights.js';
import { cards, cardText, cardById, cardTag } from '../data/archive.js';
import { logs, logFor, lastLog } from '../data/logs.js';
import { dict } from '../src/i18n.js';
import { shapes } from '../src/silhouettes.js';
import { AnomalyEngine, SHADOW } from '../src/anomaly-engine.js';
import { Night, CHOICES } from '../src/night.js';
import { openNights, addUnique, normalize, recordClear, recordFail, dutyTotals, logReadable, firstRun } from '../src/storage.js';
import { parseParams, touchMode, portraitBlocked, pauseForPortrait, TOUCH_SHORT_SIDE } from '../src/params.js';
import { TOUCH, setTouchLayout, isTouchLayout, railTop, railMetrics, sideHtml, sideTouchHeight, textWidth } from '../src/camera.js';
import { setTouchText, t } from '../src/i18n.js';
import { showsPedestal } from '../src/camera.js';
import { viewState, formatClock, formatCountdown, DAWN_SOON, figureArt, exhibitHtml, exhibitLayout, roomBackHtml, depthShade, FEED, sceneHtml, feedScene, explainKey, railLayout, railHtml, RAIL, RAIL_TOP, pickedExhibit, PICK, archiveButtonState, shadowState, feedAction, ROOM, markLayout, marksHtml, TRAIL, FIGURE } from '../src/camera.js';
import { art, manifestFiles, roomSrc, OLD_VARIANTS } from '../data/art-manifest.js';
import { cardArt, howtoHtml, HOWTO_RULES, endingParts, endingNo, dutyHtml, endingMarksHtml, archiveListHtml, lastLogHtml, renderEnding, renderTitle, renderPause, renderResult, cardHtml, ARCHIVE, archiveListH, nearestScroll, archiveStep, logEntries, logListHtml, logDetailHtml, logRowName, archiveHtml, archiveTabStep, ARCHIVE_TABS, renderArchive } from '../src/screens.js';
import { setLang, getLang } from '../src/i18n.js';
import { createRng } from '../src/rng.js';
import { shadowArtHtml, peekArtHtml, threatLook } from '../src/threat-art.js';
import * as audio from '../src/audio.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
let passes = 0;
function check(name, cond, detail = '') {
  if (cond) {
    passes++;
  } else {
    failures++;
    console.log(`FAIL  ${name}${detail ? `  -> ${detail}` : ''}`);
  }
}
function section(name) {
  console.log(`- ${name}`);
}

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    if (f === 'node_modules' || f.startsWith('.')) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = walk(ROOT);
const jsFiles = files.filter((f) => f.endsWith('.js'));

// ---------- syntax ----------
section('syntax');
for (const f of jsFiles) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  check(`syntax ${relative(ROOT, f)}`, r.status === 0, r.stderr.trim());
}

// ---------- no external requests ----------
section('no external requests');
const self = fileURLToPath(import.meta.url);
for (const f of files.filter((f) => /\.(js|html|css)$/.test(f) && f !== self)) {
  const src = readFileSync(f, 'utf8');
  check(`no http(s) URL in ${relative(ROOT, f)}`, !/https?:\/\//i.test(src));
}
{
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  check('index.html references are relative', refs.every((r) => !r.startsWith('/') && !r.includes('//')), refs.join(', '));
}

// ---------- i18n ----------
section('i18n');
const en = Object.keys(dict.en);
const ja = Object.keys(dict.ja);
const missingJa = en.filter((k) => !(k in dict.ja));
const missingEn = ja.filter((k) => !(k in dict.en));
check('ja has every en key', missingJa.length === 0, missingJa.join(', '));
check('en has every ja key', missingEn.length === 0, missingEn.join(', '));
check('no empty strings', [...Object.values(dict.en), ...Object.values(dict.ja)].every((s) => typeof s === 'string' && s.length > 0));

// ---------- data ----------
section('data');
check('6 rooms', rooms.length === 6);
const roomIds = new Set();
const exIds = new Set();
for (const r of rooms) {
  check(`room id unique ${r.id}`, !roomIds.has(r.id));
  roomIds.add(r.id);
  check(`room name key ${r.nameKey}`, r.nameKey in dict.en);
  if (!r.corridor) check(`room ${r.id} has 3+ exhibits`, r.exhibits.length >= 3, String(r.exhibits.length));
  for (const e of r.exhibits) {
    check(`exhibit id unique ${e.id}`, !exIds.has(e.id));
    exIds.add(e.id);
    check(`exhibit ${e.id} name key`, e.nameKey in dict.en);
    check(`exhibit ${e.id} now look`, e.look && e.look.now in shapes, e.look && e.look.now);
    check(`exhibit ${e.id} old look`, e.look.old === null || e.look.old in shapes, e.look.old);
    check(`exhibit ${e.id} second old look`, !('old2' in e.look) || (!!e.look.old && e.look.old2 in shapes && e.look.old2 !== e.look.old), e.look.old2);
    check(`exhibit ${e.id} position`, [e.x, e.y, e.w].every((v) => typeof v === 'number' && v >= 0 && v <= 100));
  }
}
const anomalyIds = new Set();
for (const a of anomalies) {
  check(`anomaly id unique ${a.id}`, !anomalyIds.has(a.id));
  anomalyIds.add(a.id);
  const room = rooms.find((r) => r.id === a.room);
  check(`anomaly ${a.id} room exists`, !!room, a.room);
  check(`anomaly ${a.id} not in corridor`, !(room && room.corridor));
  check(`anomaly ${a.id} kind`, a.kind === 'theory' || a.kind === 'plain', a.kind);
  const type = a.effect && a.effect.type;
  check(`anomaly ${a.id} effect type`, ANOMALY_TYPES.includes(type), type);
  if (type === 'dark') {
    check(`anomaly ${a.id} dark has no exhibit`, a.exhibit === null);
  } else if (MARK_TYPES.includes(type)) {
    // footprints / a figure: reported themselves, not an exhibit and not the room
    check(`anomaly ${a.id} reported as its mark`, a.exhibit === MARK[type] && a.kind === 'plain' && !(room && room.exhibits.some((e) => e.id === a.exhibit)));
    if (type === 'prints') {
      const tr = a.effect.trail || {};
      check(`anomaly ${a.id} footprints come from an exhibit of the room`, !!(room && room.exhibits.some((e) => e.id === a.effect.from)), a.effect.from);
      check(`anomaly ${a.id} trail inside the feed`, ['x0', 'y0', 'x1', 'y1'].every((k) => typeof tr[k] === 'number' && tr[k] > 0 && tr[k] < 100));
    } else {
      check(`anomaly ${a.id} figure inside the feed`, [a.effect.x, a.effect.y].every((v) => typeof v === 'number' && v > 0 && v < 100));
    }
  } else {
    const ex = room && room.exhibits.find((e) => e.id === a.exhibit);
    check(`anomaly ${a.id} exhibit exists`, !!ex, a.exhibit);
    if (type === 'old') check(`anomaly ${a.id} exhibit has its old look (${oldVariant(a)})`, !!(ex && ex.look[oldVariant(a)]) && ['old', 'old2'].includes(oldVariant(a)));
    if (type === 'swap') {
      const other = room && room.exhibits.find((e) => e.id === a.effect.with);
      check(`anomaly ${a.id} swaps with another exhibit of the room`, !!other && a.effect.with !== a.exhibit && a.kind === 'plain', a.effect.with);
      check(`anomaly ${a.id} swaps two standing models`, !!ex && !!other && !ex.hang && !other.hang);
    }
    if (type === 'upside') check(`anomaly ${a.id} upside down: only a hung model`, !!(ex && ex.hang === true));
  }
  if (type === 'label') check(`anomaly ${a.id} label key`, a.effect.labelKey in dict.en, a.effect.labelKey);
}
const theory = anomalies.filter((a) => a.kind === 'theory');
check('17 theory anomalies', theory.length === 17, String(theory.length));
for (const id of ['trex-upright', 'iguanodon-horn', 'raptor-scaly', 'bronto-label', 'elasmo-head', 'diplo-sprawl', 'brachio-swamp', 'stego-flat', 'spino-upright', 'ovi-label', 'iguanodon-kangaroo', 'apato-skull', 'mosa-fringe', 'plateo-sprawl', 'coelo-cannibal', 'ovi-old', 'skull-bison'])
  check(`theory ${id} defined`, theory.some((a) => a.id === id));
{
  // two more theories (20261118-museum-23-two-more-theories)
  const by = (id) => anomalies.find((a) => a.id === id);
  const ovi = rooms.find((r) => r.id === 'cretaceous').exhibits.find((e) => e.id === 'oviraptor');
  const skull = rooms.find((r) => r.id === 'preplab').exhibits.find((e) => e.id === 'triceratops-skull');
  check('ovi-old: the Oviraptor old look', by('ovi-old').room === 'cretaceous' && by('ovi-old').exhibit === 'oviraptor' && oldVariant(by('ovi-old')) === 'old');
  check('ovi-old: look.old is the oviraptor-thief silhouette', ovi.look.old === 'oviraptor-thief' && 'oviraptor-thief' in shapes);
  check('ovi-old: oviraptor_old.webp is in the manifest', art.old.includes('oviraptor'));
  check('ovi-old: the old look is drawn from the picture (silhouette when the art list has none)', (() => { const fa = figureArt(ovi, { old: true }); const fb = figureArt(ovi, { old: true }, { now: [], old: [], unknown: false, rooms: [] }); return fa.kind === 'art' && fb.kind === 'sil' && fb.key === 'oviraptor-thief'; })());
  check('ovi-old and ovi-label are never out together', clash(by('ovi-old'), by('ovi-label')));
  check('skull-bison: the plaque reads Bison alticornis / バイソン・アルティコルニス', by('skull-bison').room === 'preplab' && by('skull-bison').exhibit === 'triceratops-skull' && by('skull-bison').effect.type === 'label' && dict.en[by('skull-bison').effect.labelKey] === 'Bison alticornis' && dict.ja[by('skull-bison').effect.labelKey] === 'バイソン・アルティコルニス');
  check('skull-bison: the look does not change', oldVariant(by('skull-bison')) === null && skull.look.old === null);
  check('the two come after the fifteen, in order', theory.slice(-2).map((a) => a.id).join() === 'ovi-old,skull-bison');
}
{
  // the five of the more-theory memo: what they change, and from which night
  const by = (id) => anomalies.find((a) => a.id === id);
  const firstNight = (def) => nights.find((n) => n.types.includes(def.effect.type)).night;
  check('iguanodon-kangaroo: the second old look of the Iguanodon', by('iguanodon-kangaroo').exhibit === 'iguanodon' && oldVariant(by('iguanodon-kangaroo')) === 'old2' && oldVariant(by('iguanodon-horn')) === 'old');
  check('apato-skull / mosa-fringe / plateo-sprawl: old looks', ['apato-skull', 'mosa-fringe', 'plateo-sprawl'].every((id) => oldVariant(by(id)) === 'old'));
  check('coelo-cannibal: plaque "The cannibal dinosaur" / 共食いをした恐竜', by('coelo-cannibal').effect.type === 'label' && dict.en[by('coelo-cannibal').effect.labelKey] === 'The cannibal dinosaur' && dict.ja[by('coelo-cannibal').effect.labelKey] === '共食いをした恐竜');
  const from = ['iguanodon-kangaroo', 'apato-skull', 'mosa-fringe', 'plateo-sprawl', 'coelo-cannibal'].map((id) => `${id}:${firstNight(by(id))}`).join();
  check('the five come from nights 1 / 1 / 1 / 1 / 2', from === 'iguanodon-kangaroo:1,apato-skull:1,mosa-fringe:1,plateo-sprawl:1,coelo-cannibal:2', from);
  check('new silhouettes', ['iguanodon-kangaroo', 'apatosaurus-skull', 'mosasaurus-fringe', 'plateosaurus-sprawl'].every((k) => k in shapes));
  check('two old looks of the Iguanodon', (() => { const ig = rooms.find((r) => r.id === 'cretaceous').exhibits.find((e) => e.id === 'iguanodon'); return ig.look.old === 'iguanodon-horn' && ig.look.old2 === 'iguanodon-kangaroo'; })());
}
for (const r of rooms.filter((r) => !r.corridor)) {
  const n = anomalies.filter((a) => a.room === r.id && a.kind === 'plain').length;
  check(`room ${r.id} has 3+ plain anomalies`, n >= 3, String(n));
}
check('night 1 defined', nights.some((n) => n.night === 1));
const n1 = nightConfig(1);
check('night 1 interval 15-22', n1.spawnMin === 15 && n1.spawnMax === 22);
check('night 1 max 3 at once', n1.maxActive === 3);
check('night 1 scripted trex-upright at 8s, hint 20s later', n1.scripted[0].anomaly === 'trex-upright' && n1.scripted[0].at === 8 && n1.scripted[0].hintAfter === 20);
check('night 1 hint tip about the daytime record', n1.scripted[0].hintTip === 'tip.archive' && 'tip.archive' in dict.en && dict.ja['tip.archive'] === '『昼の記録』を押すと、もとの姿と見比べられます（一晩に3回まで）' && dict.en['tip.archive'] === 'Press Archive photo to compare with how it was (3 per night).');
check('every night: 3 daytime record photos of 3 seconds', nights.every((x) => x.photoUses === 3 && x.photoSeconds === 3) && nightConfig(9).photoUses === 3);
for (const s of n1.scripted) check(`scripted ${s.anomaly} exists`, anomalyIds.has(s.anomaly));
check('NIGHT_SECONDS is 120', NIGHT_SECONDS === 120);
check('nights past the story fall back', nightConfig(6).night === 6 && nightConfig(6).scripted.length === 0 && nightConfig(6).finale === null);
check(
  'night 1 stage seconds 25 / 12 / 10 / 6, plain 35',
  n1.absentAfter === 25 && n1.corridorAfter === 12 && n1.doorAfter === 10 && n1.failAfter === 6 && n1.plainMissAfter === 35,
);
{
  // the threat-timing memo: shorter stages for the 120 s night, plain anomalies missed after 35 s on every night
  const want = '25/12/10/6 22/11/9/6 20/10/8/5 18/9/7/5 16/8/7/5';
  const got = nights.map((n) => `${n.absentAfter}/${n.corridorAfter}/${n.doorAfter}/${n.failAfter}`).join(' ');
  check('stage seconds per night (threat-timing table)', got === want, got);
  check('plain missed after 35 s on every night', nights.every((n) => n.plainMissAfter === 35), nights.map((n) => n.plainMissAfter).join());
  for (const n of nights) {
    const total = n.absentAfter + n.corridorAfter + n.doorAfter + n.failAfter;
    check(`night ${n.night}: anomaly -> failed takes at most half the night`, total <= NIGHT_SECONDS / 2, `${total}s of ${NIGHT_SECONDS}s`);
  }
}
check('night 1 has no noise / NO SIGNAL', n1.noise === null && n1.signalLoss === null);
check('night 2 has noise, no NO SIGNAL', !!nightConfig(2).noise && nightConfig(2).signalLoss === null);
check('night 3 has noise and NO SIGNAL', !!nightConfig(3).noise && !!nightConfig(3).signalLoss);
for (const n of nights) {
  for (const k of ['absentAfter', 'corridorAfter', 'doorAfter', 'failAfter', 'plainMissAfter'])
    check(`night ${n.night} ${k} is a positive number`, typeof n[k] === 'number' && n[k] > 0, String(n[k]));
  for (const k of ['noise', 'signalLoss']) {
    const v = n[k];
    if (v === null) continue;
    check(`night ${n.night} ${k} ranges`, v.everyMin > 0 && v.everyMin <= v.everyMax && v.durMin > 0 && v.durMin <= v.durMax);
  }
  const ns = n.noise;
  if (ns) check(`night ${n.night} noise lasts 0.3-0.8s`, ns.durMin >= 0.3 && ns.durMax <= 0.8);
  const sl = n.signalLoss;
  if (sl) check(`night ${n.night} NO SIGNAL lasts 3-6s`, sl.durMin >= 3 && sl.durMax <= 6);
}

// ---------- anomaly engine (headless) ----------
section('anomaly engine');
const roomList = rooms.map((r) => r.id);

// Simulates a player that switches cameras pseudo-randomly. Returns a log.
function simulate(seed, { dt = 0.1, seconds = NIGHT_SECONDS, config = n1, viewSeed = 7, fixEvery = 0 } = {}) {
  const engine = new AnomalyEngine({ rooms, anomalies, config, seed });
  const view = createRng(viewSeed);
  let viewed = 'triassic';
  let nextSwitch = 3;
  const log = [];
  const problems = [];
  let maxActive = 0;
  let fixTimer = 0;
  for (let t = dt; t <= seconds + 1e-9; t += dt) {
    if (t >= nextSwitch) {
      viewed = view.pick(roomList);
      nextSwitch = t + view.range(1, 8);
    }
    const evs = engine.update(t, viewed).filter((ev) => ev.type === 'spawn');
    for (const ev of evs) {
      log.push(`${t.toFixed(1)}:${ev.id}`);
      if (ev.room === viewed) problems.push(`spawned ${ev.id} in watched room at ${t.toFixed(1)}`);
    }
    const ex = engine.active.filter((a) => a.def.exhibit !== null).map((a) => `${a.def.room}/${a.def.exhibit}`);
    if (new Set(ex).size !== ex.length) problems.push(`overlap at ${t.toFixed(1)}: ${ex.join(',')}`);
    maxActive = Math.max(maxActive, engine.active.length);
    if (fixEvery) {
      fixTimer += dt;
      if (fixTimer >= fixEvery && engine.active.length) {
        fixTimer = 0;
        const a = engine.active[0].def;
        engine.report(a.room, a.exhibit);
      }
    }
  }
  return { log, problems, maxActive };
}

let allProblems = [];
let overLimit = 0;
let totalSpawns = 0;
for (let seed = 1; seed <= 60; seed++) {
  for (const fixEvery of [0, 12, 40]) {
    const r = simulate(seed, { viewSeed: seed * 3 + 1, fixEvery });
    allProblems = allProblems.concat(r.problems);
    if (r.maxActive > n1.maxActive) overLimit++;
    totalSpawns += r.log.length;
  }
}
check('never spawns in the watched room / never overlaps on an exhibit', allProblems.length === 0, allProblems.slice(0, 5).join(' | '));
check('never exceeds the max at once', overLimit === 0, String(overLimit));
check('anomalies do spawn', totalSpawns > 0);

{
  const a = simulate(12345, { fixEvery: 15 });
  const b = simulate(12345, { fixEvery: 15 });
  const c = simulate(54321, { fixEvery: 15 });
  check('same seed -> same result', a.log.join() === b.log.join() && a.log.length > 0);
  check('different seed -> different result', a.log.join() !== c.log.join());
}
{
  // first anomaly is trex-upright at 8s (player on CAM 1)
  const e = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 99 });
  let first = null;
  for (let t = 0.1; t < 60 && !first; t += 0.1) {
    const evs = e.update(t, 'triassic');
    if (evs.length) first = { t, id: evs[0].id };
  }
  check('first anomaly is trex-upright at 8s', first && first.id === 'trex-upright' && Math.abs(first.t - 8) < 0.11, JSON.stringify(first));

  // watching CAM 3 delays it until the player looks away, and nothing else comes first
  const e2 = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 99 });
  let first2 = null;
  for (let t = 0.1; t < 120 && !first2; t += 0.1) {
    const evs = e2.update(t, t < 50 ? 'cretaceous' : 'triassic');
    if (evs.length) first2 = { t, id: evs[0].id };
  }
  check('scripted anomaly waits while its room is watched', first2 && first2.id === 'trex-upright' && first2.t >= 50, JSON.stringify(first2));

  // interval 15-22 s between spawns
  const sim = simulate(7, { fixEvery: 5, viewSeed: 1 });
  const times = sim.log.map((l) => Number(l.split(':')[0]));
  const gaps = times.slice(1).map((v, i) => v - times[i]);
  check('spawn gaps are within 15-22s', gaps.length > 0 && gaps.every((g) => g >= 15 - 0.11 && g <= 22 + 0.11), gaps.map((g) => g.toFixed(1)).join(','));
  // night 1: nothing happens for more than 20 s in a row (first at 8 s, then every 15-22 s)
  let worstQuiet = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const ts = [0, ...simulate(seed, { fixEvery: 5, viewSeed: seed }).log.map((l) => Number(l.split(':')[0]))];
    worstQuiet = Math.max(worstQuiet, ...ts.slice(1).map((v, i) => v - ts[i]));
  }
  check('night 1: no quiet stretch longer than 22 s between anomalies (20 seeds)', worstQuiet <= 22 + 0.11, worstQuiet.toFixed(1));
}
{
  // report: right exhibit fixes, dark is fixed by any exhibit in the room
  const e = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 1 });
  e.force('triassic-dark', 0);
  e.force('coelo-flip', 0);
  check('report fixes the exhibit anomaly first', e.report('triassic', 'coelophysis').id === 'coelo-flip');
  check('report on any exhibit fixes the dark room', e.report('triassic', 'eoraptor').id === 'triassic-dark');
  check('report without anomaly returns null', e.report('triassic', 'eoraptor') === null);
  check('force respects exhibit overlap', e.force('iguanodon-horn', 0) && e.force('iguanodon-flip', 0) === null);
  // the room itself (exhibit null): only the room-wide anomaly
  const r = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 1 });
  r.force('skull-flip', 0);
  check('engine: room report with only an exhibit anomaly -> null', r.report('preplab', null) === null && r.activeIn('preplab').length === 1);
  r.force('preplab-dark', 0);
  check('engine: room report fixes the dark room, not the exhibit', r.report('preplab', null).id === 'preplab-dark' && r.activeIn('preplab').map((a) => a.id).join() === 'skull-flip');
}

// ---------- night rules ----------
section('night');
function makeNight(seed = 1, cfg = n1, nightSeconds = NIGHT_SECONDS) {
  return new Night({ number: cfg.night || 1, config: cfg, rooms, anomalies, seed, nightSeconds });
}
// Night 1 rules without spawns of its own (only forced anomalies), long night
const quiet = { ...n1, scripted: [], spawnMin: 1e6, spawnMax: 1e6 };
const quietNight = (seed = 1, cfg = quiet) => makeNight(seed, cfg, 1e5);
// Night 1 stage times from data/nights.js, counted from the anomaly: when each stage starts
const AT = {
  absent: n1.absentAfter,
  corridor: n1.absentAfter + n1.corridorAfter,
  door: n1.absentAfter + n1.corridorAfter + n1.doorAfter,
  failed: n1.absentAfter + n1.corridorAfter + n1.doorAfter + n1.failAfter,
};
{
  // reporting the room itself (a click on the wall / floor: exhibit null)
  const dark = quietNight(3);
  dark.force('preplab-dark');
  check('room report in a dark room -> fixed', dark.report('preplab', null) === 'fixed' && dark.lastDef.id === 'preplab-dark' && dark.found === 1 && dark.falseReports === 0 && !dark.locked && dark.active.length === 0);
  check('room report fixed: its line is the dark one', explainKey(dark.lastDef) === 'explain.dark');
  const calm = quietNight(3);
  check('room report with nothing in the room -> No anomaly', calm.report('preplab', null) === 'none' && calm.falseReports === 1 && calm.locked && calm.lock === n1.falseReportLock);
  const exOnly = quietNight(3);
  exOnly.force('skull-flip');
  check('room report with only an exhibit anomaly -> No anomaly, the exhibit stays', exOnly.report('preplab', null) === 'none' && exOnly.falseReports === 1 && exOnly.locked && exOnly.active.map((d) => d.id).join() === 'skull-flip');
  const other = quietNight(3);
  other.force('triassic-dark');
  check('room report: the dark of another room is not fixed', other.report('preplab', null) === 'none' && other.active.map((d) => d.id).join() === 'triassic-dark');
  const corr = quietNight(3);
  const corridorId = rooms.find((x) => x.corridor).id;
  check('room report on the corridor camera with nothing -> No anomaly', corr.report(corridorId, null) === 'none' && corr.falseReports === 1);
  const locked = quietNight(3);
  locked.report('preplab', null);
  locked.force('preplab-dark');
  check('room report while locked -> locked (nothing fixed)', locked.report('preplab', null) === 'locked' && locked.active.length === 1);
  // as before: an exhibit in a dark room fixes the dark; with both, the exhibit anomaly first
  const old = quietNight(3);
  old.force('preplab-dark');
  check('exhibit report in a dark room still fixes the dark', old.report('preplab', 'workbench') === 'fixed' && old.lastDef.id === 'preplab-dark');
  const both = quietNight(3);
  both.force('preplab-dark');
  both.force('skull-flip');
  check('dark + exhibit anomaly: the exhibit report fixes the exhibit first', both.report('preplab', 'triceratops-skull') === 'fixed' && both.lastDef.id === 'skull-flip' && both.active.map((d) => d.id).join() === 'preplab-dark');
  check('dark + exhibit anomaly: then the room report fixes the dark', both.report('preplab', null) === 'fixed' && both.lastDef.id === 'preplab-dark');
  // the archive photo refuses it like any report
  const ph = quietNight(3);
  ph.force('preplab-dark');
  ph.startArchive('preplab');
  check('room report while the daytime record is on screen -> archive', ph.report('preplab', null) === 'archive' && ph.active.length === 1);
}
// Run for `seconds` looking at `view`, in frames of fast-forward `fast`. Returns events.
function run(night, seconds, view, fast = 1) {
  const dt = (1 / 60) * fast;
  const end = night.t + seconds;
  const out = [];
  while (night.state === 'playing' && night.t < end - 1e-9) {
    for (const ev of night.update(Math.min(dt, end - night.t), view)) out.push({ ...ev, t: night.t });
  }
  return out;
}
function fixAll(night) {
  for (const d of night.active.slice()) night.report(d.room, d.exhibit);
}
for (const fast of [1, 10]) {
  const night = makeNight(3);
  const dt = (1 / 60) * fast;
  let clearedAt = null;
  while (night.state === 'playing' && night.t < 400) {
    night.update(dt, 'corridor');
    fixAll(night);
    if (night.state === 'cleared') clearedAt = night.t;
  }
  check(`clears at 6:00 (fast ${fast})`, night.state === 'cleared' && Math.abs(clearedAt - NIGHT_SECONDS) < 1e-6, `${night.state} ${clearedAt}`);
  check(`clock shows 06:00 at the end (fast ${fast})`, formatClock(night.clock) === '06:00', formatClock(night.clock));
}
{
  const night = makeNight(3);
  night.update(NIGHT_SECONDS / 2, 'corridor');
  check('clock 03:00 at half time', formatClock(night.clock) === '03:00', formatClock(night.clock));
}
// ---------- coming down from the pedestal ----------
section('threat');
const stageSteps = ['absent', 'corridor', 'door', 'failed'];
for (const fast of [1, 10]) {
  // anomaly -> absent -> corridor -> door -> failed at the night 1 seconds, never looking at CAM 6
  const night = quietNight(5);
  night.force('trex-upright');
  const evs = run(night, 200, 'triassic', fast).filter((e) => stageSteps.includes(e.type));
  const order = evs.map((e) => e.type).join('>');
  check(`stages in order (fast ${fast})`, order === stageSteps.join('>'), order);
  const at = Object.fromEntries(evs.map((e) => [e.type, e.t]));
  const want = AT;
  for (const k of stageSteps)
    check(`${k} at ${want[k]}s (fast ${fast})`, at[k] !== undefined && Math.abs(at[k] - want[k]) < 0.3, String(at[k]));
  check(`failed by trex-upright (fast ${fast})`, night.state === 'failed' && night.breach && night.breach.id === 'trex-upright');
}
for (const fast of [1, 10]) {
  // a real night 1 left alone: trex-upright (8s) comes down and the night is lost at 8 + 53 s (about a minute)
  const night = makeNight(5);
  const evs = run(night, NIGHT_SECONDS, 'triassic', fast);
  const mine = evs.filter((e) => e.id === 'trex-upright' && ['spawn', 'absent', 'corridor', 'door', 'failed'].includes(e.type));
  check(`night 1 left alone: trex comes all the way (fast ${fast})`, mine.map((e) => e.type).join('>') === 'spawn>absent>corridor>door>failed', mine.map((e) => e.type).join('>'));
  const lostAt = n1.scripted[0].at + AT.failed;
  check(`night 1 left alone: lost at ~${lostAt}s (fast ${fast})`, night.state === 'failed' && Math.abs(night.t - lostAt) < 0.3 && lostAt <= 65, String(night.t));
  const hint = evs.find((e) => e.type === 'hint');
  check(`night 1: the hint comes before the exhibit leaves (fast ${fast})`, !!hint && hint.t < n1.scripted[0].at + n1.absentAfter, hint ? String(hint.t) : 'no hint');
  const tips = evs.filter((e) => e.type === 'tip');
  check(`night 1: corridor tip once, at the first absent (fast ${fast})`, tips.length === 1 && tips[0].key === 'tip.absent' && tips[0].key in dict.ja);
}
{
  const night = quietNight(5, { ...nightConfig(2), scripted: [], spawnMin: 1e6, spawnMax: 1e6 });
  night.force('trex-upright');
  check('night 2: no corridor tip', run(night, 50, 'triassic').every((e) => e.type !== 'tip'));
}
{
  // the timings follow data/nights.js
  const cfg = { ...quiet, absentAfter: 10, corridorAfter: 5, doorAfter: 4, failAfter: 2 };
  const night = quietNight(5, cfg);
  night.force('trex-upright');
  const evs = run(night, 60, 'triassic').filter((e) => stageSteps.includes(e.type));
  check('stage seconds come from the night settings', evs.length === 4 && Math.abs(evs[3].t - 21) < 0.1, evs.map((e) => `${e.type}@${e.t.toFixed(2)}`).join(' '));
}
for (const fast of [1, 10]) {
  // CAM 6 on screen: corridor / door timers stop, and the change waits for the switch
  const night = quietNight(6);
  night.force('trex-upright');
  run(night, AT.corridor + 1, 'triassic', fast);
  check(`in the corridor after ${AT.corridor + 1}s (fast ${fast})`, night.engine.stageOf('trex-upright') === 'corridor');
  const age = night.engine.threat().age;
  const seen = run(night, 120, 'corridor', fast);
  check(`watching CAM 6: no move for 120s (fast ${fast})`, night.engine.stageOf('trex-upright') === 'corridor' && night.state === 'playing' && seen.every((e) => e.type !== 'door'));
  check(`watching CAM 6: corridor time frozen (fast ${fast})`, Math.abs(night.engine.threat().age - age) < 1e-9);
  run(night, n1.doorAfter, 'triassic', fast);
  check(`looked away ${n1.doorAfter}s -> at the door (fast ${fast})`, night.engine.stageOf('trex-upright') === 'door');
  run(night, 120, 'corridor', fast);
  check(`watching CAM 6: door time frozen (fast ${fast})`, night.state === 'playing' && night.engine.stageOf('trex-upright') === 'door');
  run(night, n1.failAfter + 0.3, 'triassic', fast);
  check(`looked away ${n1.failAfter}s at the door -> failed (fast ${fast})`, night.state === 'failed');
}
{
  // watching CAM 6 does not stop the other rooms; the step into the corridor waits until you look away
  const night = quietNight(6);
  night.force('trex-upright');
  run(night, AT.absent + 1, 'corridor');
  check('other rooms keep going while CAM 6 is watched', night.engine.stageOf('trex-upright') === 'absent');
  run(night, 60, 'corridor');
  check('does not appear in the corridor while CAM 6 is watched', night.engine.stageOf('trex-upright') === 'absent');
  run(night, 0.25, 'triassic');
  check('appears in the corridor once you look away', night.engine.stageOf('trex-upright') === 'corridor');
}
{
  // skull-bison: the plaque changes, and left alone the skull steps down and comes to the corridor
  // (20261118-museum-23). It goes cart and all: no empty pedestal is drawn, only the plaque stays.
  const lab = rooms.find((r) => r.id === 'preplab');
  const skullView = (night) => viewState(lab, night.engine.activeIn('preplab'), night.engine.absentIn('preplab')).items.find((i) => i.ex.id === 'triceratops-skull');
  const night = quietNight(8);
  night.force('skull-bison');
  run(night, 1, 'triassic');
  const v0 = skullView(night);
  check('skull-bison: the plaque reads label.bison, the skull itself stays as it is', v0.labelKey === 'label.bison' && v0.old === false && v0.gone === false);
  setLang('en');
  check('skull-bison: the plaque on the rail reads Bison alticornis', railHtml([v0]).includes('Bison alticornis'));
  run(night, AT.absent, 'triassic');
  check('skull-bison: steps down when left alone', night.engine.stageOf('skull-bison') === 'absent');
  const v1 = skullView(night);
  check('skull-bison: off its cart, the picture gone and no pedestal left', v1.absent && v1.gone && !showsPedestal(v1) && !exhibitHtml(v1).includes('class="pedestal"'));
  check('skull-bison: its plaque stays on the rail', railHtml([v1]).includes(t('ex.triceratops-skull')));
  check('a model that steps down still leaves its pedestal (not on a cart)', showsPedestal(viewState(rooms.find((r) => r.id === 'cretaceous'), [], ['trex']).items.find((i) => i.ex.id === 'trex')));
  run(night, AT.corridor - AT.absent + 1, 'triassic');
  check('skull-bison: comes to the corridor', night.engine.stageOf('skull-bison') === 'corridor');
  const ex = lab.exhibits.find((e) => e.id === 'triceratops-skull');
  check('skull-bison: its shadow is the skull picture blacked out', shadowArtHtml(ex, undefined, anomalies.find((a) => a.id === 'skull-bison')).includes('triceratops-skull.webp') && shadowArtHtml(ex, undefined, anomalies.find((a) => a.id === 'skull-bison')).includes('blackened'));
}
{
  // the exhibit does not leave while its own room is watched
  const night = quietNight(6);
  night.force('trex-upright');
  run(night, 80, 'cretaceous');
  check('never leaves its pedestal on screen', night.engine.stageOf('trex-upright') === 'anomaly');
  run(night, 0.25, 'triassic');
  check('leaves as soon as you look away', night.engine.stageOf('trex-upright') === 'absent');
}
const cre = rooms.find((r) => r.id === 'cretaceous');
const trexView = (night) => viewState(cre, night.engine.activeIn('cretaceous'), night.engine.absentIn('cretaceous')).items.find((i) => i.ex.id === 'trex');
for (const stage of ['corridor', 'door']) {
  // report the shadow -> back on its pedestal as it was
  const night = quietNight(7);
  night.force('trex-upright');
  run(night, (stage === 'corridor' ? AT.corridor : AT.door) + 1, 'triassic');
  check(`${stage}: reached`, night.engine.stageOf('trex-upright') === stage);
  check(`${stage}: pedestal is empty`, trexView(night).gone === true && trexView(night).absent === true);
  const r = night.report('corridor', SHADOW);
  check(`${stage}: report the shadow -> repelled`, r === 'repelled' && night.found === 1 && night.repelled === 1, r);
  check(`${stage}: no longer active`, !night.engine.isActive('trex-upright') && night.threat === null);
  const v = trexView(night);
  check(`${stage}: back on its pedestal, as it is now`, v.gone === false && v.old === false && v.absent === false);
  run(night, 30, 'triassic');
  check(`${stage}: night goes on`, night.state === 'playing');
}
{
  const night = quietNight(7);
  night.force('trex-upright');
  run(night, AT.absent + 5, 'triassic');
  const r = night.report('cretaceous', 'trex');
  check('absent: reporting the pedestal does not bring it back', r === 'absent' && night.engine.stageOf('trex-upright') === 'absent', r);
  check('absent: no lock, not a false report', !night.locked && night.falseReports === 0);
  const night2 = quietNight(7);
  check('shadow report with nothing in the corridor -> none', night2.report('corridor', SHADOW) === 'none');
}
{
  // plain anomalies never leave; after plainMissAfter s they count as missed and fade
  const miss = n1.plainMissAfter;
  let bad = [];
  for (const def of anomalies.filter((a) => a.kind === 'plain')) {
    const night = quietNight(9);
    night.force(def.id);
    const evs = run(night, miss - 0.2, 'corridor');
    const before = night.engine.stageOf(def.id);
    evs.push(...run(night, 0.5, 'corridor'));
    if (evs.some((e) => ['absent', 'corridor', 'door', 'failed'].includes(e.type))) bad.push(`${def.id} came down`);
    if (before !== 'anomaly') bad.push(`${def.id} gone before ${miss}s`);
    if (night.engine.isActive(def.id) || night.engine.missed !== 1) bad.push(`${def.id} not missed at ${miss}s`);
  }
  check(`plain: never absent, missed at ${miss}s`, bad.length === 0, bad.slice(0, 5).join(', '));
  const night = quietNight(9);
  night.force('coelo-flip');
  run(night, 80, 'triassic');
  check('plain: does not fade while its room is watched', night.engine.stageOf('coelo-flip') === 'anomaly');
  check('missed count includes faded ones', (() => {
    const n = quietNight(9);
    n.force('coelo-flip');
    n.force('raptor-dup');
    run(n, miss + 1, 'corridor');
    return n.missed === 2 && n.active.length === 0;
  })());
}
{
  // one at a time in the corridor
  const night = quietNight(11);
  night.force('trex-upright');
  night.force('diplo-sprawl');
  run(night, AT.corridor + 1, 'preplab');
  const stages = ['trex-upright', 'diplo-sprawl'].map((id) => night.engine.stageOf(id)).sort().join(',');
  check('second one waits as absent', stages === 'absent,corridor', stages);
  run(night, 5, 'preplab');
  const threats = night.engine.active.filter((a) => a.stage === 'corridor' || a.stage === 'door').length;
  check('still one in the corridor', threats === 1, String(threats));
  const first = night.threat.def.id;
  night.report('corridor', SHADOW);
  run(night, 0.25, 'preplab');
  check('the next one comes once the corridor is free', night.threat && night.threat.def.id !== first);
}
{
  // unattended nights: never more than one in the corridor
  let worst = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const cfg = { ...n1, maxActive: 6, spawnMin: 5, spawnMax: 8, theoryRatio: 1 };
    const night = makeNight(seed, cfg, 1e5);
    const view = createRng(seed);
    while (night.state === 'playing' && night.t < 400) {
      night.update(0.25, view.pick(roomList));
      worst = Math.max(worst, night.engine.active.filter((a) => a.stage === 'corridor' || a.stage === 'door').length);
    }
  }
  check('at most one in the corridor at a time', worst === 1, String(worst));
}

// ---------- camera trouble ----------
section('camera trouble');
{
  // NO SIGNAL: that room counts as not watched
  const night = quietNight(12);
  night.force('trex-upright');
  run(night, AT.corridor + 1, 'triassic');
  night.forceSignalLoss('corridor', 6);
  check('NO SIGNAL: CAM 6 is not watched', night.effectiveView('corridor') === null && night.isSignalLost('corridor'));
  const age = night.engine.threat().age;
  run(night, 5, 'corridor');
  check('NO SIGNAL on CAM 6: the shadow keeps coming', night.engine.threat().age - age > 4.9, String(night.engine.threat().age - age));
  run(night, 2, 'corridor');
  check('signal back after its seconds', !night.isSignalLost('corridor') && night.effectiveView('corridor') === 'corridor');
  const age2 = night.engine.threat().age;
  run(night, 5, 'corridor');
  check('signal back: frozen again', Math.abs(night.engine.threat().age - age2) < 1e-9);

  // anomalies can appear in the room while its camera has no signal, never while it is on screen
  const spawny = { ...n1, scripted: [], spawnMin: 0.5, spawnMax: 0.5, maxActive: 99, theoryRatio: 0 };
  const a = makeNight(3, spawny, 1e5);
  a.forceSignalLoss('triassic', 30);
  const inLost = run(a, 29, 'triassic').filter((e) => e.type === 'spawn' && e.room === 'triassic').length;
  const b = makeNight(3, spawny, 1e5);
  const inWatched = run(b, 29, 'triassic').filter((e) => e.type === 'spawn' && e.room === 'triassic').length;
  check('NO SIGNAL: anomalies can appear in that room', inLost > 0, String(inLost));
  check('on screen: no anomaly appears there', inWatched === 0, String(inWatched));

  // the exhibit can leave its pedestal while its camera has no signal
  const c = quietNight(12);
  c.force('trex-upright');
  c.forceSignalLoss('cretaceous', 1e4);
  run(c, AT.absent + 1, 'cretaceous');
  check('NO SIGNAL: the exhibit can leave meanwhile', c.engine.stageOf('trex-upright') === 'absent');
}
for (const n of [1, 2, 3]) {
  const night = makeNight(21, nightConfig(n));
  const evs = [];
  while (night.state === 'playing') {
    evs.push(...night.update(1 / 6, 'triassic'));
    fixAll(night);
  }
  const noise = evs.filter((e) => e.type === 'noise');
  const lost = evs.filter((e) => e.type === 'nosignal');
  if (n === 1) check('night 1: no noise, no NO SIGNAL', noise.length === 0 && lost.length === 0, `${noise.length} ${lost.length}`);
  if (n === 2) check('night 2: noise, no NO SIGNAL', noise.length > 0 && lost.length === 0, `${noise.length} ${lost.length}`);
  if (n === 3) {
    check('night 3: noise and NO SIGNAL', noise.length > 0 && lost.length > 0, `${noise.length} ${lost.length}`);
    check('night 3: noise 0.3-0.8s', noise.every((e) => e.seconds >= 0.3 && e.seconds <= 0.8));
    check('night 3: NO SIGNAL 3-6s', lost.every((e) => e.seconds >= 3 && e.seconds <= 6));
  }
}
{
  const a = makeNight(4, nightConfig(3));
  const b = makeNight(4, nightConfig(3));
  const log = (n) => {
    const out = [];
    while (n.state === 'playing' && n.t < 120) for (const e of n.update(0.25, 'jurassic')) out.push(`${e.type}:${e.room || ''}`);
    return out.join();
  };
  check('camera trouble is the same for the same seed', log(a) === log(b));
}

// ---------- the old fail rule is gone ----------
section('old rule removed');
{
  const night = quietNight(5);
  night.force('coelo-flip');
  night.force('ptera-vanish');
  night.force('skull-flip');
  run(night, 25, 'corridor');
  check('3 left for 25s -> still playing', night.state === 'playing');
  for (const n of nights) check(`night ${n.night} has no failActive / failSeconds`, !('failActive' in n) && !('failSeconds' in n));
  for (const f of ['src/night.js', 'src/anomaly-engine.js', 'src/camera.js', 'data/nights.js'])
    check(`${f} has no overload rule`, !/failActive|failSeconds|overload/.test(readFileSync(join(ROOT, f), 'utf8')));
  check('no overload text', !('hud.overload' in dict.en) && !('hud.overload' in dict.ja));
}

// ---------- threat art ----------
section('threat art');
for (const def of anomalies.filter((a) => a.kind === 'theory')) {
  const ex = rooms.find((r) => r.id === def.room).exhibits.find((e) => e.id === def.exhibit);
  check(`${def.id}: shadow / peek art`, /<svg|<img/.test(shadowArtHtml(ex)) && /<svg|<img/.test(peekArtHtml(ex)));
  check(`${def.id}: shadow / peek art for this anomaly`, /<svg|<img/.test(shadowArtHtml(ex, undefined, def)) && /<svg|<img/.test(peekArtHtml(ex, undefined, def)));
  const v = oldVariant(def);
  check(`${def.id}: shadow takes the look the anomaly showed`, threatLook(ex, def) === (v ? ex.look[v] : ex.look.now), threatLook(ex, def));
}
{
  // Iguanodon: the corridor shadow and the face at the camera follow which old look it left in
  const ig = rooms.find((r) => r.id === 'cretaceous').exhibits.find((e) => e.id === 'iguanodon');
  const horn = anomalies.find((a) => a.id === 'iguanodon-horn');
  const roo = anomalies.find((a) => a.id === 'iguanodon-kangaroo');
  check('iguanodon shadow: horn / kangaroo', threatLook(ig, horn) === 'iguanodon-horn' && threatLook(ig, roo) === 'iguanodon-kangaroo');
  const svgOf = (k) => shapes[k];
  check('iguanodon silhouettes in the corridor', shadowArtHtml(ig, { now: [], old: [], old2: [] }, roo).includes(svgOf('iguanodon-kangaroo')) && peekArtHtml(ig, { now: [], old: [], old2: [] }, horn).includes(svgOf('iguanodon-horn')));
  const stub = { now: ['iguanodon'], old: ['iguanodon'], old2: ['iguanodon'], unknown: false, rooms: [] };
  check('iguanodon pictures in the corridor: _old / _old2, blacked out', shadowArtHtml(ig, stub, horn).includes('iguanodon_old.webp') && shadowArtHtml(ig, stub, roo).includes('iguanodon_old2.webp') && peekArtHtml(ig, stub, roo).includes('blackened'));
  check('no old2 picture yet -> kangaroo silhouette, not the horn picture', shadowArtHtml(ig, { ...stub, old2: [] }, roo).includes('<svg') && !shadowArtHtml(ig, { ...stub, old2: [] }, roo).includes('<img'));
  const bronto = anomalies.find((a) => a.id === 'bronto-label');
  const apato = rooms.find((r) => r.id === 'jurassic').exhibits.find((e) => e.id === 'apatosaurus');
  check('plaque anomaly: shadow keeps the look of now (no skull)', threatLook(apato, bronto) === 'apatosaurus');
  // plaque anomalies (the shape did not change): the picture of now, blacked out, not the silhouette
  for (const id of ['bronto-label', 'ovi-label', 'coelo-cannibal']) {
    const def = anomalies.find((a) => a.id === id);
    const ex = rooms.find((r) => r.id === def.room).exhibits.find((e) => e.id === def.exhibit);
    const want = `assets/exhibits/${ex.id}.webp`;
    const sh = shadowArtHtml(ex, undefined, def);
    const pk = peekArtHtml(ex, undefined, def);
    const ok = (h) => h.includes('<img') && !h.includes('<svg') && h.includes(want) && h.includes('blackened');
    check(`${id}: shadow / peek are the picture of now, blacked out`, !art.now.includes(ex.id) || (ok(sh) && ok(pk) && sh.includes('threat-shadow') && pk.includes('threat-peek')), sh);
  }
  const noArt = { now: [], old: [], old2: [], unknown: false, rooms: [] };
  check('plaque anomaly, no picture at all -> silhouette', shadowArtHtml(apato, noArt, bronto).includes('<svg') && peekArtHtml(apato, noArt, bronto).includes('<svg'));
  check('plaque anomaly, only the old picture -> not the old picture (the shape did not change)', !shadowArtHtml(apato, { ...noArt, old: ['apatosaurus'] }, bronto).includes('_old'));
  const skull = anomalies.find((a) => a.id === 'apato-skull');
  check('old-look anomaly with its picture: still the old picture', shadowArtHtml(apato, { ...noArt, now: ['apatosaurus'], old: ['apatosaurus'] }, skull).includes('apatosaurus_old.webp'));
  // the corridor camera passes the anomaly on
  const night = quietNight(5);
  night.force('iguanodon-kangaroo');
  run(night, AT.corridor + 1, 'triassic');
  const sh = shadowState(night.threat, (r, e) => rooms.find((x) => x.id === r).exhibits.find((x) => x.id === e));
  check('kangaroo in the corridor: shadowState carries the anomaly', !!sh && sh.def.id === 'iguanodon-kangaroo');
  const cor = rooms.find((r) => r.corridor);
  check('kangaroo in the corridor: drawn as the kangaroo', feedScene(cor, night).html.includes(svgOf('iguanodon-kangaroo')) || feedScene(cor, night).html.includes('iguanodon_old2.webp'));
  check('main.js passes the anomaly to the face at the camera', /peekArtHtml\(ex, undefined, n\.breach\)/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')));
}
{
  // wrong report: 5 s lock, time keeps going
  const night = makeNight(2);
  night.update(1, 'triassic');
  const r = night.report('triassic', 'coelophysis');
  check('wrong report -> none', r === 'none');
  check('wrong report counted', night.falseReports === 1);
  check('locked right after a wrong report', night.locked && night.report('triassic', 'eoraptor') === 'locked');
  const t0 = night.t;
  night.update(4.9, 'triassic');
  check('still locked at 4.9s', night.locked);
  night.update(0.2, 'triassic');
  check('unlocked after 5s', !night.locked);
  check('time runs while locked', night.t - t0 > 5);
}
{
  // right report
  const night = makeNight(2);
  night.force('coelo-flip');
  check('right report -> fixed', night.report('triassic', 'coelophysis') === 'fixed' && night.found === 1 && night.active.length === 0);
}
for (const fast of [1, 10]) {
  // hint "CAM 3" 20 s after trex-upright if not fixed
  const night = makeNight(4);
  const dt = (1 / 60) * fast;
  let hintAt = null;
  let hintCam = null;
  let spawnAt = null;
  let hintWhileAbsent = false;
  let hintTip = null;
  while (night.t < n1.scripted[0].at + AT.absent + 5 && night.state === 'playing') {
    for (const ev of night.update(dt, 'triassic')) {
      if (ev.type === 'spawn' && ev.id === 'trex-upright') spawnAt = night.t;
      if (ev.type === 'hint') {
        hintAt = night.t;
        hintCam = night.hint && night.hint.cam;
        hintTip = ev.tip;
      }
    }
    if (night.engine.stageOf('trex-upright') === 'absent' && night.hint) hintWhileAbsent = true;
  }
  check(`hint CAM 3 20s after trex-upright (fast ${fast})`, spawnAt !== null && hintAt !== null && Math.abs(hintAt - spawnAt - 20) < 0.3 && hintCam === 3, `${spawnAt} ${hintAt}`);
  check(`night 1 hint comes with the daytime record tip (fast ${fast})`, hintTip === 'tip.archive');
  check(`hint goes away once trex leaves its pedestal (fast ${fast})`, !hintWhileAbsent && night.engine.stageOf('trex-upright') === 'absent');
}
{
  const night = makeNight(4);
  while (night.t < 9) night.update(0.1, 'triassic');
  night.report('cretaceous', 'trex');
  let hinted = false;
  while (night.t < 60) for (const ev of night.update(0.1, 'triassic')) if (ev.type === 'hint') hinted = true;
  check('no hint if trex was already fixed', !hinted);
}

// ---------- sound ----------
section('sound');
// Sample arguments for every exported function of audio.js
const AUDIO_ARGS = {
  configure: [{ enabled: true, level: 2 }],
  setEnabled: [true],
  setLevel: [0],
  setHidden: [true],
  setStatic: [true],
  setTitleCreaks: [true],
  playCreak: [-0.8],
  playDrag: [0.4],
  playFootstep: [true],
  playNoise: [0.5],
  playChime: [true],
  playFail: [false, 1],
  stopAmbience: [0.2],
  panForRoom: ['jurassic', rooms],
};
function callAllAudio(mod) {
  const errors = [];
  const fns = Object.entries(mod).filter(([, v]) => typeof v === 'function');
  for (const [name, fn] of fns) {
    try {
      fn(...(AUDIO_ARGS[name] || []));
      if (name === 'playFail') fn(true, 0);
      if (name === 'playChime') fn(false);
    } catch (e) {
      errors.push(`${name}: ${e.message}`);
    }
  }
  try {
    const d = mod.createSoundDirector();
    d.reset();
    d.onEvents([{ type: 'spawn', room: 'triassic' }, { type: 'absent', room: 'jurassic' }, { type: 'failed' }, { type: 'cleared' }]);
    d.onReport('fixed');
    d.onCamSwitch();
    d.onCard();
    d.onUnknown();
    d.update(0.1, quietNight(1), 'triassic');
  } catch (e) {
    errors.push(`director: ${e.message}`);
  }
  return { count: fns.length, errors };
}
{
  check('node has no AudioContext', typeof globalThis.AudioContext === 'undefined');
  const r = callAllAudio(audio);
  check('audio.js: every function runs without an AudioContext', r.errors.length === 0 && r.count > 10 && audio.audioErrors().length === 0, [...r.errors, ...audio.audioErrors()].join(' | '));
  for (const k of ['playCreak', 'playDrag', 'playFootstep', 'playCamSwitch', 'playReportOk', 'playReportBad', 'playNoise', 'setStatic', 'playPage', 'playChime', 'playFail', 'playDawn', 'playUnknown', 'startAmbience', 'setTitleCreaks'])
    check(`audio.js exports ${k}`, typeof audio[k] === 'function');
  // the synth code itself runs against a stand-in AudioContext (child process: audio.js keeps module state)
  const fake = `
    const param = (v = 0) => ({ value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(x) { if (!(x > 0)) throw new Error('exp ramp to ' + x); }, setTargetAtTime() {}, cancelScheduledValues() {} });
    const node = (extra = {}) => ({ connect(n) { return n; }, disconnect() {}, start() {}, stop() {}, ...extra });
    let made = 0;
    let oscs = 0;
    globalThis.AudioContext = class {
      constructor() { this.currentTime = 1; this.sampleRate = 8000; this.state = 'suspended'; this.destination = node(); made++; }
      resume() { this.state = 'running'; return Promise.resolve(); }
      suspend() { this.state = 'suspended'; return Promise.resolve(); }
      createGain() { return node({ gain: param(1) }); }
      createBiquadFilter() { return node({ frequency: param(350), Q: param(1), type: 'lowpass' }); }
      createOscillator() { oscs++; return node({ frequency: param(440), detune: param(0), type: 'sine' }); }
      createBufferSource() { return node({ buffer: null, loop: false }); }
      createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
      createDynamicsCompressor() { return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
      createStereoPanner() { return node({ pan: param() }); }
      createDelay() { return node({ delayTime: param() }); }
    };
    globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
    const a = await import(process.argv[1]);
    const errs = [];
    a.configure({ enabled: true, level: 1 });
    a.unlock();
    a.startAmbience();
    for (const [k, f] of Object.entries(a)) {
      if (typeof f !== 'function' || ['createSoundDirector', 'panForRoom', 'configure', 'setEnabled', 'setHidden'].includes(k)) continue;
      try { f(); } catch (e) { errs.push(k + ': ' + e.message); }
      if (!a.isEnabled()) errs.push(k + ' turned the sound off');
    }
    a.setHidden(true); a.setHidden(false); a.setEnabled(false); a.setEnabled(true);
    a.playFail(true, 0); a.playChime(false); a.setStatic(true); a.setStatic(false); a.setLevel(2); a.stopAll();
    for (let i = 0; i < 30; i++) { a.playCreak(i / 15 - 1); a.playDrag(0.5); a.playFootstep(i % 2 === 0); }
    errs.push(...a.audioErrors());
    console.log(JSON.stringify({ made, oscs, errs }));
  `;
  const res = spawnSync(process.execPath, ['--input-type=module', '-e', fake, pathToFileURL(join(ROOT, 'src/audio.js')).href], { encoding: 'utf8' });
  let out = null;
  try {
    out = JSON.parse(res.stdout.trim().split('\n').pop());
  } catch (e) {
    out = null;
  }
  check('audio.js runs against a stand-in AudioContext', res.status === 0 && out && out.made === 1 && out.oscs > 60 && out.errs.length === 0, res.stderr.trim() || res.stdout.trim());
}
{
  // CAM 1..5 from left to right, corridor in the middle
  const pans = rooms.filter((r) => !r.corridor).map((r) => audio.panForRoom(r.id, rooms));
  check('pan: CAM 1-5 go from left to right', pans.length === 5 && pans.every((p, i) => i === 0 || p > pans[i - 1]), pans.join(','));
  check('pan: CAM 1 is left, CAM 5 is right', pans[0] < -0.5 && pans[4] > 0.5 && pans.every((p) => p >= -1 && p <= 1), pans.join(','));
  check('pan: CAM 3 in the middle, corridor in the middle', Math.abs(pans[2]) < 1e-9 && audio.panForRoom('corridor', rooms) === 0);
}
// Recorder in place of the sound functions
function recorder() {
  const calls = [];
  const sfx = new Proxy({}, { get: (_, name) => (...args) => calls.push({ name, args }) });
  return { calls, sfx, names: () => calls.map((c) => c.name) };
}
function directed({ on = true, reduce = false } = {}) {
  const rec = recorder();
  const cues = [];
  const d = audio.createSoundDirector({ sfx: rec.sfx, rooms, cue: (p) => cues.push(p), isOn: () => on, reduced: () => reduce, failDelay: 1.8 });
  return { rec, cues, d };
}
// Run a night with the director attached, like main.js does (frames of 1/60 s)
function runSound(night, d, seconds, view) {
  const end = night.t + seconds;
  while (night.state === 'playing' && night.t < end - 1e-9) {
    const dt = Math.min(1 / 60, end - night.t);
    d.onEvents(night.update(dt, view));
    d.update(dt, night, view);
  }
}
{
  // spawn -> creak from the room's side; absent -> drag; corridor -> footsteps unless CAM 6 is on screen; fail
  const { rec, d } = directed();
  const night = quietNight(5);
  d.onEvent(night.force('trex-upright'));
  const creak = rec.calls.find((c) => c.name === 'playCreak');
  check('spawn -> playCreak with the room pan', !!creak && creak.args[0] === audio.panForRoom('cretaceous', rooms), JSON.stringify(creak));
  runSound(night, d, AT.absent + 1, 'triassic');
  const drag = rec.calls.filter((c) => c.name === 'playDrag');
  check('absent -> playDrag once', drag.length === 1 && drag[0].args[0] === audio.panForRoom('cretaceous', rooms), String(drag.length));
  check('no footsteps before the corridor', !rec.names().includes('playFootstep'));
  runSound(night, d, n1.corridorAfter, 'triassic'); // 1 s into the corridor
  const stepsFar = rec.calls.filter((c) => c.name === 'playFootstep');
  check('corridor, CAM 6 not watched -> footsteps', stepsFar.length >= 1 && stepsFar.every((c) => c.args[0] === false), String(stepsFar.length));
  const before = stepsFar.length;
  runSound(night, d, 10, 'corridor');
  check('watching CAM 6 -> footsteps stop', rec.calls.filter((c) => c.name === 'playFootstep').length === before);
  // at the door after doorAfter - 1 s; 3 s more so the first near step always falls inside (step jitter is random)
  runSound(night, d, n1.doorAfter + 2, 'triassic');
  const near = rec.calls.filter((c) => c.name === 'playFootstep' && c.args[0] === true).length;
  check('at the door -> nearer footsteps', near >= 1, String(near));
  const nearGaps = [];
  {
    // closer steps come more often
    const farWin = n1.doorAfter - 1;
    const nearWin = n1.failAfter - 1;
    const r2 = directed();
    const n2 = quietNight(5);
    n2.force('trex-upright');
    runSound(n2, r2.d, AT.corridor + 0.5, 'triassic');
    const c0 = r2.rec.calls.filter((c) => c.name === 'playFootstep').length;
    runSound(n2, r2.d, farWin, 'triassic');
    const far = r2.rec.calls.filter((c) => c.name === 'playFootstep').length - c0;
    runSound(n2, r2.d, 1, 'triassic'); // 0.5 s into the door
    const c1 = r2.rec.calls.filter((c) => c.name === 'playFootstep').length;
    runSound(n2, r2.d, nearWin, 'triassic');
    const nearN = r2.rec.calls.filter((c) => c.name === 'playFootstep').length - c1;
    nearGaps.push(farWin / far, nearWin / nearN);
  }
  check('footsteps closer together at the door', nearGaps[1] < nearGaps[0], nearGaps.map((g) => g.toFixed(2)).join(' vs '));
  runSound(night, d, 10, 'triassic');
  const fail = rec.calls.find((c) => c.name === 'playFail');
  check('failed -> playFail (full)', night.state === 'failed' && !!fail && fail.args[0] === false && fail.args[1] === 1.8, JSON.stringify(fail));
  const r = directed({ reduce: true });
  r.d.onEvent({ type: 'failed' });
  check('reduce jump scares -> playFail(reduced)', r.rec.calls.some((c) => c.name === 'playFail' && c.args[0] === true));
}
{
  // reports
  const { rec, d } = directed();
  for (const res of ['fixed', 'repelled', 'none', 'absent', 'locked', 'ended']) d.onReport(res);
  check('report fixed / repelled -> playReportOk', rec.names().filter((n) => n === 'playReportOk').length === 2);
  check('report none -> playReportBad (locked / ended silent)', rec.names().filter((n) => n === 'playReportBad').length === 2);
  d.onCamSwitch();
  check('camera switch -> playCamSwitch', rec.names().includes('playCamSwitch'));
  d.onCard();
  d.onUnknown();
  check('card / unknown -> playPage / playUnknown', rec.names().includes('playPage') && rec.names().includes('playUnknown'));
}
{
  // dawn, hourly clock
  const { rec, d } = directed();
  const night = makeNight(3);
  while (night.state === 'playing') {
    d.onEvents(night.update(0.25, 'corridor'));
    d.update(0.25, night, 'corridor');
    fixAll(night);
  }
  const chimes = rec.calls.filter((c) => c.name === 'playChime');
  check('clock chimes once on each hour 1-5', chimes.filter((c) => c.args[0] === false).length === 5, String(chimes.length));
  check('6:00 -> one long chime + dawn', chimes.filter((c) => c.args[0] === true).length === 1 && rec.names().includes('playDawn'));
}
{
  // noise / NO SIGNAL
  const { rec, d } = directed();
  d.onEvent({ type: 'noise', seconds: 0.5 });
  check('noise -> playNoise', rec.calls.some((c) => c.name === 'playNoise' && c.args[0] === 0.5));
  const night = quietNight(12);
  night.forceSignalLoss('jurassic', 3);
  runSound(night, d, 1, 'triassic');
  check('NO SIGNAL elsewhere -> no hiss', !rec.calls.some((c) => c.name === 'setStatic'));
  runSound(night, d, 1, 'jurassic');
  check('NO SIGNAL on screen -> hiss on', rec.calls.filter((c) => c.name === 'setStatic').map((c) => c.args[0]).join() === 'true');
  runSound(night, d, 2, 'jurassic');
  check('signal back -> hiss off', rec.calls.filter((c) => c.name === 'setStatic').map((c) => c.args[0]).join() === 'true,false');
}
{
  // sound off: nothing plays, the waveform mark shows (same side as the sound)
  const { rec, cues, d } = directed({ on: false });
  const night = quietNight(5);
  d.onEvent(night.force('trex-upright'));
  runSound(night, d, 100, 'triassic');
  d.onReport('fixed');
  d.onReport('none');
  d.onCamSwitch();
  d.onEvent({ type: 'cleared' });
  check('sound off: no sound function is called', rec.calls.length === 0, rec.names().join(','));
  check('sound off: waveform mark at the spawn, room side', cues.length === 1 && cues[0] === audio.panForRoom('cretaceous', rooms), JSON.stringify(cues));
  const on = directed({ on: true });
  on.d.onEvent({ type: 'spawn', room: 'triassic' });
  check('sound on: no waveform mark', on.cues.length === 0);
}
{
  // the sound never changes the night (its randomness is separate)
  const log = (withSound) => {
    const night = makeNight(8, nightConfig(3));
    const { d } = directed();
    const out = [];
    const view = createRng(4);
    while (night.state === 'playing' && night.t < 150) {
      const v = view.pick(roomList);
      const evs = night.update(0.25, v);
      if (withSound) {
        d.onEvents(evs);
        d.update(0.25, night, v);
      }
      for (const e of evs) out.push(`${e.type}:${e.id || e.room || ''}`);
    }
    return out.join();
  };
  check('same seed -> same night with or without sound', log(true) === log(false));
}
{
  // no audio files
  check('no audio files in the project', !files.some((f) => /\.(mp3|ogg|wav|m4a|aac|flac|opus|webm)$/i.test(f)));
  const src = readFileSync(join(ROOT, 'src/audio.js'), 'utf8');
  check('audio.js loads nothing', !/\bfetch\(|new Audio\(|decodeAudioData|import\s*\(/.test(src));
}

// ---------- story: five nights ----------
section('five nights');
{
  check('LAST_NIGHT is 5', LAST_NIGHT === 5);
  check('nights 1-5 defined, in order', nights.length === 5 && nights.every((n, i) => n.night === i + 1), nights.map((n) => n.night).join());
  const keys = ['spawnMin', 'spawnMax', 'maxActive', 'theoryRatio', 'newTheory', 'absentAfter', 'corridorAfter', 'doorAfter', 'failAfter', 'plainMissAfter', 'falseReportLock'];
  for (const n of nights) {
    const missing = keys.filter((k) => typeof n[k] !== 'number' || !(n[k] >= 0));
    check(`night ${n.night} has every number`, missing.length === 0, missing.join(', '));
    check(`night ${n.night} spawnMin <= spawnMax`, n.spawnMin <= n.spawnMax);
    for (const k of ['noise', 'signalLoss', 'finale']) check(`night ${n.night} has ${k}`, k in n);
    check(`night ${n.night} has scripted / fixtures lists`, Array.isArray(n.scripted) && Array.isArray(n.fixtures));
  }
  // the table of the design memo
  const want = [
    [1, 15, 22, 3, 0.5, 25],
    [2, 13, 20, 3, 0.5, 22],
    [3, 11, 17, 4, 0.5, 20],
    [4, 10, 15, 4, 0.6, 18],
    [5, 9, 14, 5, 0.6, 16],
  ];
  for (const [no, a, b, max, ratio, absent] of want) {
    const n = nightConfig(no);
    check(`night ${no}: ${a}-${b}s, max ${max}, theory ${ratio}, absent ${absent}s`, n.spawnMin === a && n.spawnMax === b && n.maxActive === max && n.theoryRatio === ratio && n.absentAfter === absent);
  }
  const trouble = nights.map((n) => `${n.noise ? 'N' : '-'}${n.signalLoss ? 'S' : '-'}`).join(' ');
  check('noise from night 2, NO SIGNAL from night 3', trouble === '-- N- NS NS NS', trouble);
  check('night 5 has more noise than night 4', nightConfig(5).noise.everyMax < nightConfig(4).noise.everyMax);
  check('night 3 has less NO SIGNAL than night 4', nightConfig(3).signalLoss.everyMin > nightConfig(4).signalLoss.everyMin);
  check('every night is harder than the one before', nights.every((n, i) => i === 0 || (n.spawnMax < nights[i - 1].spawnMax && n.absentAfter < nights[i - 1].absentAfter)));
  check('only night 5 has the finale', nights.filter((n) => n.finale).map((n) => n.night).join() === '5');
  const f = nightConfig(5).finale;
  check('finale at 5:30 on the T. rex in the Cretaceous Hall (CAM 3)', f.hour === 5.5 && f.room === 'cretaceous' && f.exhibit === 'trex' && rooms.findIndex((r) => r.id === f.room) === 2);
  check('finale look exists', f.look in shapes && f.look !== 'trex' && f.look !== 'trex-upright');
  const fx = nightConfig(5).fixtures;
  check('night 5: one guard plaque in the Prep Lab (CAM 5)', fx.length === 1 && fx[0].room === 'preplab' && rooms.findIndex((r) => r.id === 'preplab') === 4 && fx[0].exhibit.kind === 'plaque');
  check('guard plaque text', fx[0].exhibit.nameKey in dict.en && fx[0].exhibit.nameKey in dict.ja && dict.ja[fx[0].exhibit.nameKey] === '夜間警備員　20世紀の復元');
  check('only night 5 has fixtures', nights.filter((n) => n.fixtures.length).map((n) => n.night).join() === '5');
  check('open nights', openNights(0, 5).join() === '1' && openNights(2, 5).join() === '1,2,3' && openNights(9, 5).join() === '1,2,3,4,5');
  const s = { cards: [] };
  check('addUnique', addUnique(s, 'cards', 'a') && !addUnique(s, 'cards', 'a') && addUnique(s, 'endings', 'keep') && s.cards.length === 1 && s.endings[0] === 'keep');
  // seenPlain: saved like seenTheory, broken values become an empty list
  const sp = normalize(null);
  check('seenPlain: empty list by default', Array.isArray(sp.seenPlain) && sp.seenPlain.length === 0);
  check('seenPlain: kept through JSON', addUnique(sp, 'seenPlain', 'coelo-flip') && normalize(JSON.parse(JSON.stringify(sp))).seenPlain.join() === 'coelo-flip');
  check('seenPlain: broken save -> empty list', [null, 'x', 3, { a: 1 }].every((v) => Array.isArray(normalize({ seenPlain: v }).seenPlain) && normalize({ seenPlain: v }).seenPlain.length === 0));
  // ?reset removes the whole save (seenPlain with it) before it is loaded
  const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  const storageSrc = readFileSync(join(ROOT, 'src/storage.js'), 'utf8');
  check('?reset clears the save, seenPlain included', /if \(params\.reset\) storage\.clear\(\);\s*const saved = storage\.load\(\);/.test(mainSrc) && /removeItem\(KEY\)/.test(storageSrc) && /seenPlain: \[\]/.test(storageSrc));
}
{
  // every theory anomaly comes up at least once over five nights (a player who keeps up)
  const theoryIds = anomalies.filter((a) => a.kind === 'theory').map((a) => a.id);
  const playFive = (seed) => {
    const seen = new Set();
    const view = createRng(seed * 7 + 3);
    const states = [];
    const perNight = [];
    for (let no = 1; no <= LAST_NIGHT; no++) {
      const night = new Night({ number: no, config: nightConfig(no), rooms, anomalies, seed: seed * 10 + no, nightSeconds: NIGHT_SECONDS, seenTheory: [...seen] });
      let v = 'triassic';
      let next = 0;
      let fixT = 0;
      const mine = new Set();
      while (night.state === 'playing') {
        if (night.t >= next) {
          v = view.pick(roomList);
          next = night.t + view.range(1, 6);
        }
        for (const ev of night.update(0.25, v)) {
          if (ev.type === 'spawn' && theoryIds.includes(ev.id)) {
            if (!seen.has(ev.id)) mine.add(ev.id);
            seen.add(ev.id);
          }
        }
        fixT += 0.25;
        if (fixT >= 4) {
          fixT = 0;
          fixAll(night);
          if (night.threat) night.report('corridor', SHADOW);
        }
      }
      states.push(night.state);
      perNight.push(mine.size);
    }
    return { seen, states, perNight };
  };
  const short = [];
  for (let seed = 1; seed <= 10; seed++) {
    const r = playFive(seed);
    if (r.seen.size !== theoryIds.length) short.push(`seed ${seed}: ${r.seen.size} (${r.perNight.join('/')})`);
    if (r.states.some((st) => st !== 'cleared')) short.push(`seed ${seed}: ${r.states.join(',')}`);
  }
  check(`five nights show all ${theoryIds.length} theory anomalies (10 seeds)`, theoryIds.length === cards.length && short.length === 0, short.join(' | '));
  const newSum = nights.reduce((s, n) => s + n.newTheory, 0);
  check(`newTheory of the five nights adds up to the theory anomalies or more (${newSum} >= ${theoryIds.length})`, nights.length === LAST_NIGHT && newSum >= theoryIds.length, String(newSum));
  // the two Iguanodon anomalies are never out at the same time
  {
    const busy = { ...n1, scripted: [], spawnMin: 0.5, spawnMax: 0.5, maxActive: 99, theoryRatio: 1, types: [...ANOMALY_TYPES] };
    let both = 0;
    let horn = 0;
    let roo = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const e = new AnomalyEngine({ rooms, anomalies, config: busy, seed });
      for (let t = 0.25; t < 60; t += 0.25) {
        e.update(t, 'corridor');
        if (e.isActive('iguanodon-horn') && e.isActive('iguanodon-kangaroo')) both++;
      }
      if (e.used.has('iguanodon-horn')) horn++;
      if (e.used.has('iguanodon-kangaroo')) roo++;
    }
    check('iguanodon: horn and kangaroo never at the same time (20 seeds)', both === 0 && horn > 0 && roo > 0, `both ${both}, horn ${horn}, kangaroo ${roo}`);
  }
  // without memory of earlier nights the engine would not be pushed: night 2 alone repeats what night 1 showed
  const e = new AnomalyEngine({ rooms, anomalies, config: { ...nightConfig(2), newTheory: 2 }, seed: 3, seen: theoryIds.filter((id) => id !== 'stego-flat') });
  let firstTheory = null;
  for (let t = 0.25; t < 180 && !firstTheory; t += 0.25) for (const ev of e.update(t, 'corridor')) if (theoryIds.includes(ev.id)) firstTheory = ev.id;
  check('the one theory never seen before comes first', firstTheory === 'stego-flat', String(firstTheory));

  // plain anomalies are remembered too: the ones no night has shown come before the ones seen before
  const plainDefs = anomalies.filter((a) => a.kind === 'plain');
  const plainOnly = { ...n1, scripted: [], spawnMin: 0.5, spawnMax: 0.5, maxActive: 99, theoryRatio: 0, newTheory: 0, plainMissAfter: 9999, types: [...ANOMALY_TYPES] };
  // jumped: a seen one that came while a never-seen one could have been placed (nothing is fixed here, so one
  // that shares an exhibit with one already out, or clashes with it, can wait for good)
  const firstPlains = (seed, seenPlain, count, jumped = []) => {
    const eng = new AnomalyEngine({ rooms, anomalies, config: plainOnly, seed, seenPlain });
    const seenList = Array.isArray(seenPlain) ? seenPlain : []; // a broken save counts as nothing seen
    const out = [];
    for (let t = 0.25; t < 120 && out.length < count; t += 0.25) {
      const waiting = plainDefs.filter((d) => !seenList.includes(d.id) && !eng.used.has(d.id) && eng.canPlace(d, 'corridor')).map((d) => d.id);
      for (const ev of eng.update(t, 'corridor')) {
        if (ev.type !== 'spawn') continue;
        if (seenList.includes(ev.id) && waiting.length) jumped.push(`${ev.id} before ${waiting.join('/')}`);
        out.push(ev.id);
      }
    }
    return out;
  };
  {
    const bad = [];
    for (let seed = 1; seed <= 10; seed++) {
      const seenPlain = plainDefs.filter((_, i) => i % 3 !== seed % 3).map((d) => d.id); // about two thirds seen
      const jumped = [];
      const got = firstPlains(seed, seenPlain, plainDefs.length, jumped);
      if (jumped.length || got.length === 0 || seenPlain.includes(got[0])) bad.push(`seed ${seed}: ${jumped.join(', ')} | ${got.join(',')}`);
      // and then the ones seen before, still no repeat within the night
      const all = firstPlains(seed, seenPlain, plainDefs.length);
      if (new Set(all).size !== all.length) bad.push(`seed ${seed}: repeat ${all.join(',')}`);
    }
    check('plain never seen in any night comes before plain seen in earlier nights (10 seeds)', bad.length === 0, bad.slice(0, 3).join(' | '));
    // every plain seen: repeats are fine again, the night still goes on
    const again = firstPlains(4, plainDefs.map((d) => d.id), 6);
    check('every plain seen: plain anomalies still come', again.length === 6 && new Set(again).size === 6, again.join(','));
    // broken saves: the engine does not fall over
    let ok = true;
    for (const junk of [null, 'x', 42, { a: 1 }]) {
      try {
        if (firstPlains(2, junk, 3).length !== 3) ok = false;
        const nt = new Night({ number: 1, config: nightConfig(1), rooms, anomalies, seed: 2, nightSeconds: NIGHT_SECONDS, seenTheory: junk, seenPlain: junk });
        nt.update(1, 'corridor');
      } catch (err) {
        ok = false;
      }
    }
    check('broken seenPlain / seenTheory: no crash', ok);
  }
  {
    // five nights with memory: plain repeats across nights only after every plain of those kinds was seen
    const seenP = new Set();
    let early = 0;
    for (let no = 1; no <= LAST_NIGHT; no++) {
      const night = new Night({ number: no, config: nightConfig(no), rooms, anomalies, seed: 30 + no, nightSeconds: NIGHT_SECONDS, seenPlain: [...seenP] });
      const before = new Set(seenP);
      const types = nightConfig(no).types;
      while (night.state === 'playing') {
        for (const ev of night.update(0.25, 'corridor')) {
          if (ev.type !== 'spawn') continue;
          const def = anomalies.find((a) => a.id === ev.id);
          if (def.kind !== 'plain') continue;
          const left = plainDefs.filter((d) => (!types || types.includes(d.effect.type)) && !before.has(d.id) && !night.engine.used.has(d.id) && (d.exhibit === def.exhibit || night.engine.canPlace(d, 'corridor')));
          if (before.has(def.id) && left.length) early++;
          seenP.add(def.id);
        }
        fixAll(night);
        if (night.threat) night.report('corridor', SHADOW);
      }
    }
    check('five nights: a plain from an earlier night only when none unseen was left', early === 0, String(early));
  }
  check('main.js remembers plain anomalies as seenPlain', /'seenTheory' : 'seenPlain'/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')) && /seenPlain: saved\.seenPlain/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')));
}

// ---------- first run: an anomaly shown once never comes again ----------
section('first run');
{
  const theoryIds = new Set(anomalies.filter((a) => a.kind === 'theory').map((a) => a.id));
  const allIds = anomalies.map((a) => a.id);
  const kindOf = (id) => (theoryIds.has(id) ? 'seenTheory' : 'seenPlain');
  // One night as the game plays it. style 'fast': every anomaly reported as soon as it is out (the most spawns);
  // 'none': no exhibit is ever reported, only the figure in the corridor is sent back (else the night is lost).
  // Returns { night, spawns: [id] (before the finale) }
  const playNight = (no, seed, save, style, opts = {}) => {
    const night = new Night({ number: no, config: nightConfig(no), rooms, anomalies, seed, nightSeconds: NIGHT_SECONDS, seenTheory: save.seenTheory, seenPlain: save.seenPlain, firstRun: firstRun(save, LAST_NIGHT) });
    if (opts.force) night.force(opts.force);
    const view = createRng(seed * 13 + 5);
    let v = 'triassic';
    let next = 0;
    const spawns = night.shown.slice(); // ?anomaly= one
    while (night.state === 'playing') {
      if (night.t >= next) {
        v = opts.view || view.pick(roomList);
        next = night.t + view.range(1, 6);
      }
      for (const ev of night.update(0.25, v)) if (ev.type === 'spawn') spawns.push(ev.id);
      if (style === 'fast') fixAll(night);
      if (style !== 'never' && night.threat) night.report('corridor', SHADOW);
      if (night.unknown && night.state === 'playing') night.choose('keep');
    }
    return { night, spawns };
  };
  // As main.js finishNight: a cleared night's anomalies are saved as seen, then the night / ending
  const clearInto = (save, night) => {
    for (const id of night.shown) addUnique(save, kindOf(id), id);
    save.clearedNight = Math.max(save.clearedNight || 0, night.number);
    if (night.choice) addUnique(save, 'endings', night.choice);
  };
  const playRun = (seed, style, save = normalize(null), from = 1) => {
    const out = { ids: [], perNight: [], states: [], afterTheory: [] };
    for (let no = from; no <= LAST_NIGHT; no++) {
      const { night, spawns } = playNight(no, seed * 10 + no, save, style);
      out.states.push(night.state);
      out.perNight.push(spawns.length);
      for (const id of spawns) {
        if (out.ids.filter((x) => theoryIds.has(x)).length === theoryIds.size && theoryIds.has(id)) out.afterTheory.push(id);
        out.ids.push(id);
      }
      if (night.state !== 'cleared') break;
      clearInto(save, night);
    }
    return out;
  };
  const MIN_PER_NIGHT = 5;
  for (const style of ['fast', 'none']) {
    const repeats = [];
    const thin = [];
    const lost = [];
    const afterTheory = [];
    const counts = [];
    for (let seed = 1; seed <= 20; seed++) {
      const r = playRun(seed, style);
      const dup = r.ids.filter((id, i) => r.ids.indexOf(id) !== i);
      if (dup.length) repeats.push(`seed ${seed}: ${dup.join(',')}`);
      if (r.perNight.length !== LAST_NIGHT || r.perNight.some((c) => c < MIN_PER_NIGHT)) thin.push(`seed ${seed}: ${r.perNight.join('/')}`);
      if (r.states.some((st) => st !== 'cleared')) lost.push(`seed ${seed}: ${r.states.join(',')}`);
      if (r.afterTheory.length) afterTheory.push(`seed ${seed}: ${r.afterTheory.join(',')}`);
      counts.push(r.perNight.join('/'));
    }
    check(`first run (${style}): five nights cleared (20 seeds)`, lost.length === 0, lost.slice(0, 3).join(' | '));
    check(`first run (${style}): no anomaly id twice over the five nights (20 seeds)`, repeats.length === 0, repeats.slice(0, 3).join(' | '));
    check(`first run (${style}): ${MIN_PER_NIGHT}+ anomalies every night, night 5 before the finale (20 seeds)`, thin.length === 0, thin.slice(0, 3).join(' | ') || counts.slice(0, 4).join(' '));
    check(`first run (${style}): after every theory anomaly was shown, only plain ones come`, afterTheory.length === 0, afterTheory.slice(0, 3).join(' | '));
  }
  // every theory one seen, the night asks for theory every time: plain ones still come (the other group)
  {
    const cfg = { ...nightConfig(3), theoryRatio: 1, newTheory: 4, spawnMin: 1, spawnMax: 1, maxActive: 99, plainMissAfter: 9999 };
    const e = new AnomalyEngine({ rooms, anomalies, config: cfg, seed: 5, seen: [...theoryIds], firstRun: true });
    const got = [];
    for (let t = 0.25; t < 60; t += 0.25) for (const ev of e.update(t, 'corridor')) if (ev.type === 'spawn') got.push(ev.id);
    check('first run: theory used up -> the plain group instead', got.length > 0 && got.every((id) => !theoryIds.has(id)), got.join(','));
    // and the other way: plain used up, plain asked for -> theory ones
    const e2 = new AnomalyEngine({ rooms, anomalies, config: { ...cfg, theoryRatio: 0, newTheory: 0 }, seed: 5, seenPlain: allIds.filter((id) => !theoryIds.has(id)), firstRun: true });
    const got2 = [];
    for (let t = 0.25; t < 60; t += 0.25) for (const ev of e2.update(t, 'corridor')) if (ev.type === 'spawn') got2.push(ev.id);
    check('first run: plain used up -> the theory group instead', got2.length > 0 && got2.every((id) => theoryIds.has(id)), got2.join(','));
  }
  // nothing left: nothing comes, no error, the night still clears
  {
    let ok = true;
    let spawned = 0;
    try {
      for (const no of [2, 3, 4, 5]) {
        const save = { ...normalize(null), clearedNight: no - 1, seenTheory: [...theoryIds], seenPlain: allIds.filter((id) => !theoryIds.has(id)) };
        const { night, spawns } = playNight(no, 70 + no, save, 'fast');
        spawned += spawns.length;
        if (night.state !== 'cleared') ok = false;
      }
      const e = new AnomalyEngine({ rooms, anomalies, config: { ...nightConfig(5), spawnMin: 0.5, spawnMax: 0.5 }, seed: 1, seen: [...theoryIds], seenPlain: allIds, firstRun: true });
      for (let t = 0.25; t < 60; t += 0.25) spawned += e.update(t, 'corridor').filter((ev) => ev.type === 'spawn').length;
      if (e.choose('corridor') !== null) ok = false;
    } catch (err) {
      ok = false;
    }
    check('first run: no candidate left -> nothing comes, no error, the night clears', ok && spawned === 0, `spawned ${spawned}`);
    // a small pool: the night runs dry and stays quiet (no repeat), the rest still come once each
    const e = new AnomalyEngine({ rooms, anomalies, config: { ...n1, scripted: [], spawnMin: 0.5, spawnMax: 0.5, maxActive: 99, plainMissAfter: 9999 }, seed: 2, firstRun: true });
    const got = [];
    for (let t = 0.25; t < 120; t += 0.25) {
      for (const ev of e.update(t, 'corridor')) if (ev.type === 'spawn') got.push(ev.id);
      for (const a of e.active.slice()) e.report(a.def.room, a.def.exhibit);
    }
    const pool = anomalies.filter((d) => n1.types.includes(d.effect.type)).length;
    check('first run: a night shows each of its kinds once, then nothing', got.length === pool && new Set(got).size === got.length, `${got.length} / ${pool}`);
  }
  // scripted (trex-upright) and ?anomaly= count as shown
  {
    const save = normalize(null);
    const { night, spawns } = playNight(1, 11, save, 'fast', { force: 'iguanodon-horn' });
    check('first run: the scripted one and the ?anomaly= one are shown (night.shown)', night.shown.includes('trex-upright') && night.shown.includes('iguanodon-horn') && spawns.filter((id) => id === 'iguanodon-horn').length === 1);
    clearInto(save, night);
    check('first run: ... and saved as seen when the night is cleared', save.seenTheory.includes('trex-upright') && save.seenTheory.includes('iguanodon-horn'));
    const later = playRun(4, 'fast', save, 2);
    check('first run: ... and never come again in later nights', !later.ids.includes('trex-upright') && !later.ids.includes('iguanodon-horn'), later.ids.join(','));
  }
  // a lost night: its anomalies are not saved, the retry may show them again; a cleared night's never come later
  {
    const save = { ...normalize(null), clearedNight: 1 };
    const failed = playNight(2, 21, save, 'never', { view: 'triassic' });
    check('lost night: the night is lost (setup)', failed.night.state === 'failed', failed.night.state);
    check('lost night: nothing is saved as seen', save.seenTheory.length === 0 && save.seenPlain.length === 0);
    const retry = playNight(2, 21, save, 'fast');
    const again = retry.spawns.filter((id) => failed.spawns.includes(id));
    check('lost night: the retry shows anomalies of the lost try again', again.length > 0, `${failed.spawns.join(',')} | ${retry.spawns.join(',')}`);
    clearInto(save, retry.night);
    const n3 = playNight(3, 22, save, 'fast');
    check('cleared night: its anomalies never come in the next night', retry.spawns.length > 0 && n3.spawns.every((id) => !retry.spawns.includes(id)), n3.spawns.join(','));
  }
  // after an ending (second run on): the old rule, repeats can come
  {
    const done = { ...normalize(null), clearedNight: 5, endings: ['keep'] };
    check('storage.firstRun: new save / nights 1-4 cleared -> first run', firstRun(normalize(null), LAST_NIGHT) && firstRun({ clearedNight: 4 }, LAST_NIGHT) && firstRun(null, LAST_NIGHT));
    check('storage.firstRun: night 5 cleared or an ending seen -> not the first run', !firstRun(done, LAST_NIGHT) && !firstRun({ clearedNight: 5 }, LAST_NIGHT) && !firstRun({ clearedNight: 2, endings: ['restore'] }, LAST_NIGHT));
    let repeated = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const save = { ...done, seenTheory: [], seenPlain: [] };
      const r = playRun(seed, 'fast', save);
      repeated += r.ids.filter((id, i) => r.ids.indexOf(id) !== i).length;
    }
    check('second run: anomalies can come again over five nights', repeated > 0, String(repeated));
    const full = { ...done, seenTheory: [...theoryIds], seenPlain: allIds.filter((id) => !theoryIds.has(id)) };
    const r = playNight(3, 9, full, 'fast');
    check('second run: everything seen -> anomalies still come', r.spawns.length >= MIN_PER_NIGHT, String(r.spawns.length));
  }
  // ?reset: the save is removed -> a new save is the first run again
  {
    const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
    check('?reset -> the first run again', /if \(params\.reset\) storage\.clear\(\);\s*const saved = storage\.load\(\);/.test(mainSrc) && firstRun(normalize(null), LAST_NIGHT));
    check('main.js: the Night knows the first run', /firstRun: storage\.firstRun\(saved, LAST_NIGHT\)/.test(mainSrc));
    const fin = (mainSrc.match(/function finishNight\(\) \{[\s\S]*?\r?\n\}/) || [''])[0];
    const clearPart = (fin.match(/if \(n\.state === 'cleared'\) \{[\s\S]*?return;\r?\n  \}/) || [''])[0];
    check('main.js: seen anomalies saved only when the night is cleared', /rememberShown\(n\)/.test(clearPart) && clearPart.indexOf('rememberShown') < clearPart.indexOf('clearedNight') && (mainSrc.match(/rememberShown\(/g) || []).length === 2 && !/noteSeen/.test(mainSrc));
  }
}

// ---------- story: archive ----------
section('archive');
{
  const theory = anomalies.filter((a) => a.kind === 'theory');
  check('17 cards', cards.length === 17, String(cards.length));
  check('one card per theory anomaly', theory.every((a) => cards.some((c) => c.id === a.id)) && new Set(cards.map((c) => c.id)).size === cards.length && cards.length === theory.length);
  check('the two new cards come after the fifteen (ovi-old 16, skull-bison 17)', cards[15].id === 'ovi-old' && cards[16].id === 'skull-bison');
  for (const c of cards) {
    const def = theory.find((a) => a.id === c.id);
    const ex = def && rooms.find((r) => r.id === def.room).exhibits.find((e) => e.id === def.exhibit);
    check(`card ${c.id}: exhibit name`, !!ex && c.exhibitKey === ex.nameKey && c.exhibitKey in dict.en && c.exhibitKey in dict.ja);
    for (const lang of ['en', 'ja']) {
      const txt = cardText(c, lang);
      const empty = ['old', 'when', 'why'].filter((k) => !(txt && typeof txt[k] === 'string' && txt[k].trim().length > 0));
      check(`card ${c.id} ${lang}: every field filled`, c[lang] && empty.length === 0, empty.join(', '));
    }
  }
  // years as in the design memo
  const YEARS = {
    'trex-upright': [1905, 1915],
    'iguanodon-horn': [1825, 1854, 1878, 1882],
    'raptor-scaly': [1924, 2007],
    'bronto-label': [1879, 1903, 2015],
    'elasmo-head': [1868, 1870],
    'diplo-sprawl': [1908, 1909, 1910],
    'brachio-swamp': [1951],
    'stego-flat': [1877],
    'spino-upright': [1915, 1944, 2014, 2020],
    'ovi-label': [1924, 1994], // 1994: 20261117-museum-16-card-wording-readme
    // 20261116-museum-13-more-theory
    'iguanodon-kangaroo': [1878, 1882, 1883, 1980],
    'apato-skull': [1883, 1915, 1979],
    'mosa-fringe': [1898, 1899, 2013],
    'plateo-sprawl': [1913, 1914, 1926, 2010],
    'coelo-cannibal': [1947, 2006],
    // 20261118-museum-23-two-more-theories
    'ovi-old': [1924],
    'skull-bison': [1887, 1889],
  };
  const all = [1905, 1915, 1825, 1854, 1878, 1882, 1924, 2007, 1879, 1903, 2015, 1868, 1870, 1908, 1909, 1910, 1951, 1877, 1944, 2014, 2020];
  check('the year table covers the memo list', all.every((y) => Object.values(YEARS).some((l) => l.includes(y))));
  const added = [1878, 1882, 1883, 1980, 1883, 1915, 1979, 1898, 1899, 2013, 1913, 1914, 1926, 2010, 1947, 2006];
  check('the five new cards have the years of the memo, in order', ['iguanodon-kangaroo', 'apato-skull', 'mosa-fringe', 'plateo-sprawl', 'coelo-cannibal'].flatMap((id) => YEARS[id]).join() === added.join());
  check('bronto-label: only the name story is left (1879, 1903, 2015; no skull)', !/skull|head/i.test(cardText(cardById('bronto-label'), 'en').why) && !/頭/.test(cardText(cardById('bronto-label'), 'ja').why));
  check('apato-skull: "the 1930s" / 1930年代 for the borrowed head', /1930s/.test(cardText(cardById('apato-skull'), 'en').when) && /1930年代/.test(cardText(cardById('apato-skull'), 'ja').when));
  for (const c of cards) {
    for (const lang of ['en', 'ja']) {
      const txt = cardText(c, lang);
      const s = `${txt.old} ${txt.when} ${txt.why}`;
      // decades ("1970s", "1970年代") are allowed besides the exact years
      const years = [...s.matchAll(/(\d{4})(s|年代)?/g)].filter((m) => !m[2]).map((m) => Number(m[1]));
      const wantY = YEARS[c.id];
      check(`card ${c.id} ${lang}: years ${wantY.join(', ')}`, wantY.every((y) => years.includes(y)) && years.every((y) => wantY.includes(y)), years.join(', '));
    }
  }
  check('ovi-label: whose baby is said (oviraptorid / オヴィラプトルのなかま)', /oviraptorid/.test(cardText(cardById('ovi-label'), 'en').why) && /オヴィラプトルのなかま/.test(cardText(cardById('ovi-label'), 'ja').why));
  const debate = (id) => cards.find((c) => c.id === id);
  for (const id of ['spino-upright', 'bronto-label'])
    check(`card ${id}: says the debate goes on`, /debate/.test(debate(id).en.why) && /議論が続いている/.test(debate(id).ja.why));
  // the one-line notice must fit the 1000 px feed in one line (16 px)
  const line = (lang, c) => dict[lang]['card.new'].replace('{name}', dict[lang][c.exhibitKey]).replace('{old}', c[lang].old);
  const longEn = cards.filter((c) => line('en', c).length > 118).map((c) => c.id);
  const longJa = cards.filter((c) => line('ja', c).length > 56).map((c) => c.id);
  check('card notice fits one line (en)', longEn.length === 0, longEn.join(', '));
  check('card notice fits one line (ja)', longJa.length === 0, longJa.join(', '));
}
{
  // the archive list fits the PC screen, and tags tell cards of the same exhibit apart (20261118-museum-20-archive-list-fit)
  const TAGS = {
    'trex-upright': ['直立', 'Upright'],
    'iguanodon-horn': ['鼻の角', 'Nose horn'],
    'raptor-scaly': ['うろこ', 'Scaly'],
    'bronto-label': ['ブロントサウルス', '“Brontosaurus”'],
    'elasmo-head': ['尾に頭', 'Head on the tail'],
    'diplo-sprawl': ['がに股', 'Sprawling legs'],
    'brachio-swamp': ['沼の中', 'In the swamp'],
    'stego-flat': ['寝た板', 'Flat plates'],
    'spino-upright': ['直立', 'Upright'],
    'ovi-label': ['卵どろぼう', 'Egg thief'],
    'iguanodon-kangaroo': ['カンガルー立ち', 'Kangaroo stance'],
    'apato-skull': ['ちがう頭', 'Wrong head'],
    'mosa-fringe': ['背のひだ', 'Frill'],
    'plateo-sprawl': ['がに股', 'Sprawling legs'],
    'coelo-cannibal': ['共食い', 'Cannibal'],
    'ovi-old': ['うろこ', 'Scaly'],
    'skull-bison': ['バイソン', 'Bison'],
  };
  const noTag = cards.filter((c) => !(c.tag && typeof c.tag.en === 'string' && c.tag.en.trim() && typeof c.tag.ja === 'string' && c.tag.ja.trim())).map((c) => c.id);
  check('every card has tag.en and tag.ja', noTag.length === 0, noTag.join(', '));
  const wrong = cards.filter((c) => !TAGS[c.id] || c.tag.ja !== TAGS[c.id][0] || c.tag.en !== TAGS[c.id][1]).map((c) => c.id);
  check('tags as in the memo', wrong.length === 0 && Object.keys(TAGS).length === cards.length, wrong.join(', '));
  for (const lang of ['en', 'ja']) {
    const same = [...new Set(cards.map((c) => c.exhibitKey))].map((k) => cards.filter((c) => c.exhibitKey === k)).filter((g) => g.length > 1);
    check(`same exhibit, different tags (${lang})`, same.length >= 2 && same.every((g) => new Set(g.map((c) => cardTag(c, lang))).size === g.length));
  }
  check('cardTag: none without a tag', cardTag({ id: 'x' }, 'ja') === '' && cardTag(null, 'en') === '');
  // the rows: a tag only on found cards
  const langWas = getLang();
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    const opened = ['iguanodon-horn', 'apato-skull', 'bronto-label'];
    const html = archiveListHtml(cards, opened);
    const rows = html.split('</button>').filter(Boolean);
    const bad = cards.filter((c, i) => {
      const has = rows[i].includes('class="archive-tag"');
      return opened.includes(c.id) ? !has || !rows[i].includes(`>${cardTag(c, lang)}</span>`) : has;
    });
    check(`list (${lang}): a tag on found cards only, none on ? ? ?`, rows.length === cards.length && bad.length === 0, bad.map((c) => c.id).join(', '));
    check(`list (${lang}): the tag after the name`, /<span class="archive-name">[^<]+<\/span><span class="archive-tag">/.test(rows[1]));
    check(`list (${lang}): R's last entry is not in the card list (it is in the security log, memo 28)`, !html.includes('last-log-item') && !html.includes(t('lastlog.title')));
    const card = cardHtml(cardById('apato-skull'));
    check(`card head (${lang}): the tag beside the name`, card.includes(`<div class="card-name">${t('ex.apatosaurus')}<span class="card-tag">${cardTag(cardById('apato-skull'), lang)}</span></div>`), card.slice(0, 200));
  }
  setLang(langWas);
  // PC: 15 rows (and the gaps) fit in the list's frame; the numbers are the ones style.css draws.
  // More cards (17 since 20261118-museum-23) scroll in the list's own frame (museum-20: up to 20 cards).
  const A = ARCHIVE;
  const listH = archiveListH();
  check('PC list: 15 rows x row height + gaps <= list frame', A.rows === 15 && A.rows * A.rowH + (A.rows - 1) * A.rowGap <= listH, `${A.rows * A.rowH + (A.rows - 1) * A.rowGap} > ${listH}`);
  check('PC list: more cards than fit scroll in the list (up to 20 cards)', cards.length > A.rows && cards.length <= 20);
  check('PC list: rows about 34 px, 4 px apart', A.rowH === 34 && A.rowGap === 4);
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  const rule = (sel) => ((css.match(new RegExp(`(^|\\n)${sel.replace(/[.()*>]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`)) || [])[2] || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const px = (sel, prop) => Number(((rule(sel).match(new RegExp(`(^|[;\\s])${prop}:\\s*(-?[\\d.]+)`)) || [])[2]));
  check('PC CSS: archive sizes as in ARCHIVE', /padding:\s*34px 60px/.test(rule('.archive-wrap')) && px('.archive-wrap', 'gap') === A.gap && px('.archive-head', 'height') === A.headH && px('.archive-head h2', 'line-height') === A.headH && px('.archive-item', 'height') === A.rowH && px('.archive-list', 'gap') === A.rowGap && A.h === 720);
  check('PC CSS: the rows do not shrink, padding only sideways', /flex:\s*none/.test(rule('.archive-item')) && /padding:\s*0 12px/.test(rule('.archive-item')));
  check('PC CSS: list and card scroll in their own frame', /overflow-y:\s*auto/.test(rule('.archive-list')) && /overflow-y:\s*auto/.test(rule('.archive-detail')) && /min-height:\s*0/.test(rule('.archive-body')));
  check('CSS: thin dark green scroll bars on the list and the card', /scrollbar-width:\s*thin/.test(rule('.archive-list, .archive-detail')) && /scrollbar-color:\s*#2c4440/.test(rule('.archive-list, .archive-detail')));
  check('CSS: the tag is cut with "…", the name is not', /text-overflow:\s*ellipsis/.test(rule('.archive-tag')) && /min-width:\s*0/.test(rule('.archive-tag')) && /flex:\s*none/.test(rule('.archive-name')) && !/ellipsis/.test(rule('.archive-name')));
  check('CSS: the tag darker than the text', /color:\s*#6f8a83/.test(rule('.archive-tag')) && /color:\s*#6f8a83/.test(rule('.card-tag')));
  check('touch CSS: rows keep 84 px, not the PC height', /height:\s*auto/.test(rule('html.touch .archive-item')) && px('html.touch .archive-item', 'min-height') >= TOUCH.minPress && /height:\s*auto/.test(rule('html.touch .archive-head')));
  // the row picked comes into view (block: 'nearest'), inside the list only
  check('nearestScroll: a row in view stays put', nearestScroll(100, 34, 50, 300) === 50);
  check('nearestScroll: a row below comes up to the bottom edge', nearestScroll(600, 34, 0, 580) === 54);
  check('nearestScroll: a row above comes down to the top edge', nearestScroll(40, 34, 200, 580) === 40);
  check('nearestScroll: a row taller than the view shows its top', nearestScroll(100, 700, 0, 580) === 100);
  check('arrow keys: up / down, stopping at the ends', archiveStep('ArrowDown', 14, 16) === 15 && archiveStep('ArrowDown', 15, 16) === 15 && archiveStep('ArrowUp', 0, 16) === 0 && archiveStep('ArrowUp', 3, 16) === 2 && archiveStep('KeyA', 3, 16) === null);
  const scr = readFileSync(join(ROOT, 'src', 'screens.js'), 'utf8');
  check('screens.js: the list scrolls to the row picked (click and keys), not the stage', /list\.scrollTop = nearestScroll\(row\.offsetTop/.test(scr) && /position: relative/.test(rule('.archive-list')) && !/scrollIntoView\(/.test(scr.replace(/\/\/.*$/gm, '')));
}
{
  // fixing a theory anomaly (or sending it back from the corridor) opens its card, once
  const night = quietNight(3);
  night.force('trex-upright');
  night.force('coelo-flip');
  night.report('triassic', 'coelophysis');
  check('plain fix opens no card', night.fixedTheory.length === 0);
  night.report('cretaceous', 'trex');
  check('theory fix -> card id', night.fixedTheory.join() === 'trex-upright');
  const n2 = quietNight(3);
  n2.force('diplo-sprawl');
  run(n2, AT.corridor + 1, 'triassic');
  check('sent back from the corridor -> card id', n2.report('corridor', SHADOW) === 'repelled' && n2.fixedTheory.join() === 'diplo-sprawl');
  // night 1 always gives the trex card to a player who follows the hint
  const n1n = makeNight(8);
  while (n1n.t < n1.scripted[0].at + n1.scripted[0].hintAfter + 2) n1n.update(0.25, 'triassic');
  check('night 1: trex is there to fix by the hint', n1n.hint && n1n.hint.cam === 3 && n1n.report('cretaceous', 'trex') === 'fixed' && n1n.fixedTheory[0] === 'trex-upright');
}

// ---------- story: security log ----------
section('security log');
{
  check('5 log pages', logs.length === 5 && [1, 2, 3, 4, 5].every((n) => !!logFor(n)));
  for (const n of [1, 2, 3, 4]) {
    const l = logFor(n);
    const words = l.en.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
    const chars = l.ja.replace(/\s/g, '').length;
    check(`log ${n}: not blank`, l.blank === false && l.en.length > 0 && l.ja.length > 0);
    // night 4 got four lines more for the new kinds (memo 22): up to 120 words / 300 characters
    // en rewritten as plain, whole sentences (memo 25): a little longer, up to 130 words on every night
    const maxWords = 130;
    // ja rewritten as natural Japanese (memo 24): a little longer, up to 260 (night 4: 300)
    const maxChars = n === 4 ? 300 : 260;
    check(`log ${n}: 60-${maxWords} words (en)`, words >= 60 && words <= maxWords, String(words));
    check(`log ${n}: 150-${maxChars} characters (ja)`, chars >= 150 && chars <= maxChars, String(chars));
  }
  const l5 = logFor(5);
  check('log 5: blank page', l5.blank === true && l5.en === '' && l5.ja === '');
  // memo 24: natural Japanese (no "あれら", no dash, signed "R"), the same paragraphs as en
  const jaTexts = [...logs.map((l) => l.ja), lastLog.ja];
  check('ja log and last entry: no "あれら" and no "——"', jaTexts.every((s) => !s.includes('あれら') && !s.includes('——')), jaTexts.filter((s) => s.includes('あれら') || s.includes('——')).join(' | '));
  check('ja night 1 and the last entry signed "R"', logFor(1).ja.split('\n').pop() === 'R' && lastLog.ja.split('\n\n').pop() === 'R');
  const paraBad = [1, 2, 3, 4].filter((n) => logFor(n).en.split('\n').length !== logFor(n).ja.split('\n').length);
  check('log nights 1-4: as many lines (paragraphs) in ja as in en', paraBad.length === 0, paraBad.join());
  check('last entry: as many paragraphs in ja as in en', lastLog.en.split('\n\n').length === lastLog.ja.split('\n\n').length);
  // memo 25: en reads like a note a person left (no long dashes, straight quotes, signed "R.")
  const enTexts = [...logs.map((l) => l.en), lastLog.en];
  const enBad = enTexts.filter((s) => /[—―–]/.test(s));
  check('en log and last entry: no long dash (—, ――, ——)', enBad.length === 0, enBad.join(' | '));
  const curly = enTexts.filter((s) => /[‘’“”]/.test(s));
  check('en log and last entry: straight quotes only', curly.length === 0, curly.join(' | '));
  check('en night 1 and the last entry signed "R."', logFor(1).en.split('\n').pop() === 'R.' && lastLog.en.split('\n\n').pop() === 'R.');
  check('night 4 (en): scribbled, lower case, no full stop at a line end, no apostrophe', logFor(4).en.split('\n').every((l) => !l.endsWith('.') && l === l.toLowerCase() && !l.includes("'")));
  check('en log as in memo 25 (night 1 first line, night 3 last line)', logFor(1).en.startsWith('To whoever has the night shift after me,\n') && logFor(3).en.endsWith("\nI left the light on down there. I can't tell you why I did that."));
  check('night 4 (ja): scribbled, no full stop at a line end', logFor(4).ja.split('\n').every((l) => !l.endsWith('。')));
  check('ja log as in memo 24 (night 1, first and last lines)', logFor(1).ja.startsWith('次に夜勤をやる人へ\n') && logFor(4).ja.endsWith('\nおれも、古くなるんだろうか'));
  for (const k of ['intro.log', 'intro.begin']) check(`log text ${k}`, k in dict.en && k in dict.ja);
}

// ---------- story: the finale ----------
section('finale');
{
  const n5 = nightConfig(5);
  const finaleT = (n5.finale.hour / 6) * NIGHT_SECONDS;
  const toFinale = (seed) => {
    const night = makeNight(seed, n5);
    const evs = [];
    while (night.state === 'playing' && night.t < finaleT + 1) {
      for (const ev of night.update(0.25, 'jurassic')) evs.push({ ...ev, t: night.t });
      for (const d of night.active.filter((a) => a.room !== 'jurassic')) night.report(d.room, d.exhibit);
      if (night.threat) night.report('corridor', SHADOW);
    }
    return { night, evs };
  };
  const { night, evs } = toFinale(4);
  const u = evs.find((e) => e.type === 'unknown');
  check('5:30 -> the unknown shape', !!u && Math.abs(u.t - finaleT) < 0.3 && formatClock({ h: 5, m: 30 }) === '05:30', u && String(u.t));
  check('after 5:30: still playing, before 6:00', night.state === 'playing' && night.clock.h === 5 && night.clock.m >= 30, formatClock(night.clock));
  check('5:30: every other anomaly is gone, no corridor', night.engine.active.length === 0 && night.threat === null && night.signalLoss === null);
  check('unknown on the T. rex', night.unknown && night.unknown.room === 'cretaceous' && night.unknown.exhibit === 'trex' && night.isUnknown('cretaceous', 'trex'));
  const after = run(night, 5, 'triassic').filter((e) => ['spawn', 'noise', 'nosignal', 'absent'].includes(e.type)); // 5:30 + 5 s, before 6:00 (120 s)
  check('after 5:30 nothing new happens', after.length === 0, after.map((e) => e.type).join());
  const cre5 = rooms.find((r) => r.id === 'cretaceous');
  const v = viewState(cre5, night.engine.activeIn('cretaceous'), night.engine.absentIn('cretaceous'), night.fixturesIn('cretaceous'), night.unknown).items.find((i) => i.ex.id === 'trex');
  check('the T. rex shows the unknown look', v.unknownLook === n5.finale.look && !v.gone);
  check('reporting it asks for a choice (no lock)', night.report('cretaceous', 'trex') === 'choice' && !night.locked);
  check('two choices', CHOICES.length === 2 && CHOICES.join() === 'restore,keep');
  for (const k of ['finale.ask', 'finale.restore', 'finale.keep', 'hud.unknown']) check(`finale text ${k}`, k in dict.en && k in dict.ja);
  check('no lock in the finale', night.report('jurassic', 'diplodocus') === 'none' && !night.locked);
  check('choose rejects other answers', night.choose('nope') === false && night.state === 'playing');
  for (const c of CHOICES) {
    const r = toFinale(4).night;
    check(`choose ${c} -> 6:00, cleared`, r.choose(c) === true && r.state === 'cleared' && r.choice === c && formatClock(r.clock) === '06:00');
    check(`choose ${c}: once only`, r.choose(c === 'keep' ? 'restore' : 'keep') === false && r.choice === c);
    check(`ending text for ${c}`, `ending.${c}` in dict.en && `ending.${c}` in dict.ja && `ending.mark.${c}` in dict.ja);
  }
  const idle = toFinale(4).night;
  run(idle, 40, 'cretaceous');
  check('no choice by 6:00 -> left as it is', idle.state === 'cleared' && idle.choice === 'keep');
  for (const k of ['ending.common', 'credits.studio', 'credits.event', 'credits.ai']) check(`ending text ${k}`, k in dict.en && k in dict.ja);
  // memo 24: what the unknown shape is (a theory nobody has published yet), and the endings in two sentences
  const later = 'Ten years later, a new paper came out. The animal in it looked like the one you saw that night.';
  const laterJa = '10年後、新しい論文が出た。そこに描かれていたのは、あの夜の姿だった。';
  check('finale question as in memo 24 (en, 3 lines)', dict.en['finale.ask'] === 'No match with the daytime record.\nNo match with any past reconstruction.\nNobody has published this shape yet.');
  check('finale question as in memo 24 (ja, 3 lines)', dict.ja['finale.ask'] === '昼の記録と一致しません。\n過去のどの復元とも一致しません。\nまだ、だれも発表していない姿です。');
  check('finale.ask: 3 lines in en and ja', dict.en['finale.ask'].split('\n').length === 3 && dict.ja['finale.ask'].split('\n').length === 3);
  check('finale choices as in memo 24', dict.en['finale.restore'] === "Put it back to today's theory" && dict.ja['finale.restore'] === 'いまの学説の姿に戻す' && dict.en['finale.keep'] === 'Leave it as it is' && dict.ja['finale.keep'] === 'このままにしておく');
  check('ending lines as in memo 24 (en)', dict.en['ending.restore'] === `The exhibit went back to today's theory.\n${later}` && dict.en['ending.keep'] === `The next morning, nobody noticed.\n${later}` && dict.en['ending.common'] === 'The right shape is only ever right for now.');
  check('ending lines as in memo 24 (ja)', dict.ja['ending.restore'] === `展示は、いまの学説どおりの姿に戻った。\n${laterJa}` && dict.ja['ending.keep'] === `翌朝、だれも気づかなかった。\n${laterJa}` && dict.ja['ending.common'] === '正しい姿は、いつも「いまのところ」のものだ。');
  check('ending lines: two sentences each (en, ja)', ['en', 'ja'].every((l) => ['ending.restore', 'ending.keep'].every((k) => dict[l][k].split('\n').length === 2)));
  check('credits: Rakko & Manabu / ラッコとまなぶ / GitHub Game Off 2026', dict.en['credits.studio'] === 'Rakko & Manabu' && dict.ja['credits.studio'] === 'ラッコとまなぶ' &&/GitHub Game Off 2026/.test(dict.en['credits.event']) && /GitHub Game Off 2026/.test(dict.ja['credits.event']));
  // the guard plaque: a fixed thing, not an anomaly
  const g = makeNight(2, { ...n5, spawnMin: 1e6, spawnMax: 1e6 });
  g.update(1, 'triassic');
  const plaque = g.fixturesIn('preplab');
  check('guard plaque on CAM 5 from the start', plaque.length === 1 && plaque[0].id === 'guard-plaque');
  check('guard plaque shows in the room', viewState(rooms.find((r) => r.id === 'preplab'), [], [], plaque).items.some((i) => i.ex.id === 'guard-plaque' && i.labelKey === 'ex.guardPlaque'));
  // reporting the plaque is not a wrong report: its own line, no count, no lock, the same every time
  const plaqueFx = n5.fixtures.find((f) => f.exhibit.id === 'guard-plaque');
  check('guard plaque has its note and save flag', plaqueFx.note === 'fixture.guardPlaque' && plaqueFx.flag === 'foundPlaque');
  for (let i = 1; i <= 3; i++) {
    const res = g.report('preplab', 'guard-plaque');
    check(`reporting the plaque (${i}) -> its own answer`, res === 'fixture' && g.lastFixture && g.lastFixture.note === 'fixture.guardPlaque', res);
    check(`reporting the plaque (${i}): no wrong report, no lock`, g.falseReports === 0 && !g.locked && g.lock === 0);
  }
  check('the plaque stays after reports', g.fixturesIn('preplab').some((e) => e.id === 'guard-plaque'));
  check('the plaque line (en / ja)', dict.en['fixture.guardPlaque'] === 'This plaque has been on record since opening day.' && dict.ja['fixture.guardPlaque'] === 'この札は、開館時から記録にあります。');
  {
    // a fixture without a note is still a wrong report
    const plain = makeNight(2, { ...n5, spawnMin: 1e6, spawnMax: 1e6, fixtures: [{ room: 'preplab', exhibit: { ...plaqueFx.exhibit } }] });
    check('fixture without note -> No anomaly (counted, lock)', plain.report('preplab', 'guard-plaque') === 'none' && plain.falseReports === 1 && plain.locked);
    // the finale (no lock there anyway) still answers the plaque
    const fin = makeNight(2, { ...n5, spawnMin: 1e6, spawnMax: 1e6 });
    fin.startFinale([]);
    check('plaque during the finale -> its own answer', fin.report('preplab', 'guard-plaque') === 'fixture' && fin.falseReports === 0);
  }
  {
    const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
    check('main.js: the fixture line in the usual colour, the flag saved', /res === 'fixture'/.test(mainSrc) && /monitor\.toast\(t\(fx\.note\), ''/.test(mainSrc) && /saved\[fx\.flag\] = true;\s*persist\(\);/.test(mainSrc));
    check('main.js: the ending gets foundPlaque', /foundPlaque: saved\.foundPlaque === true/.test(mainSrc));
    check('audio: the fixture answer plays no bad sound', !/'fixture'/.test(readFileSync(join(ROOT, 'src/audio.js'), 'utf8')));
    const storageSrc = readFileSync(join(ROOT, 'src/storage.js'), 'utf8');
    check('foundPlaque: saved (default false), ?reset clears it with the save', /foundPlaque: false/.test(storageSrc) && normalize(null).foundPlaque === false && normalize(JSON.parse(JSON.stringify({ foundPlaque: true }))).foundPlaque === true && normalize({ foundPlaque: 'yes' }).foundPlaque === false && /if \(params\.reset\) storage\.clear\(\);/.test(mainSrc) && /removeItem\(KEY\)/.test(storageSrc));
  }
  check('no plaque before night 5', makeNight(2, nightConfig(4)).fixturesIn('preplab').length === 0);
  check('no finale before night 5', (() => {
    const n4 = makeNight(2, nightConfig(4));
    while (n4.state === 'playing') {
      n4.update(0.5, 'corridor');
      fixAll(n4);
      if (n4.threat) n4.report('corridor', SHADOW);
    }
    return n4.state === 'cleared' && n4.unknown === null && n4.choice === null;
  })());
}

// ---------- art: list vs files, art or silhouette, pedestal ----------
section('art');
const rel = (f) => relative(ROOT, f).split('\\').join('/');
const allExhibits = rooms.flatMap((r) => r.exhibits);
const exOf = (id) => allExhibits.find((e) => e.id === id);
const roomOf = (id) => rooms.find((r) => r.id === id);
{
  const artFiles = files.map(rel).filter((f) => /^assets\/(exhibits|rooms)\//.test(f));
  const want = manifestFiles(art, nightConfig(LAST_NIGHT).finale.exhibit);
  const notThere = want.filter((f) => !artFiles.includes(f));
  const notListed = artFiles.filter((f) => !want.includes(f));
  check('art list: every listed picture exists', notThere.length === 0, notThere.join(', '));
  check('art list: every picture in assets/ is listed', notListed.length === 0, notListed.join(', '));
  check('art list: the first 13 pictures of now are still listed', art.now.length >= 13 && ['trex', 'iguanodon', 'velociraptor', 'spinosaurus', 'oviraptor', 'apatosaurus', 'diplodocus', 'brachiosaurus', 'stegosaurus', 'coelophysis', 'plateosaurus', 'eoraptor', 'elasmosaurus'].every((id) => art.now.includes(id)));
  check('art list: has old2 (second old looks)', Array.isArray(art.old2) && OLD_VARIANTS.join() === 'old,old2');
  for (const k of ['now', 'old', 'old2', 'rooms']) check(`art list: ${k} has no duplicates`, new Set(art[k]).size === art[k].length);
  check('art list: now / old / old2 ids are exhibits', [...art.now, ...art.old, ...art.old2].every((id) => !!exOf(id)), [...art.now, ...art.old, ...art.old2].filter((id) => !exOf(id)).join(', '));
  check('art list: old pictures only for exhibits with an old look', art.old.every((id) => exOf(id) && exOf(id).look.old));
  check('art list: old2 pictures only for exhibits with a second old look', art.old2.every((id) => exOf(id) && exOf(id).look.old2));
  check('art list: old2 files are <id>_old2.webp', manifestFiles({ now: [], old: [], old2: ['iguanodon'], unknown: false, rooms: [] }).join() === 'assets/exhibits/iguanodon_old2.webp');
  check('art list: rooms are rooms', art.rooms.every((id) => !!roomOf(id)));
  check('art list: unknown is a boolean', typeof art.unknown === 'boolean');
  check('room file names', ['triassic', 'jurassic', 'cretaceous', 'seasky', 'preplab', 'corridor'].map(roomSrc).join() === ['triassic', 'jurassic', 'cretaceous', 'seasky', 'lab', 'corridor'].map((n) => `assets/rooms/room_${n}.webp`).join());
  check('no image flag left in data/rooms.js', allExhibits.every((e) => !('image' in e)));
}
{
  // listed -> picture, not listed -> silhouette; old look without its picture -> old silhouette
  const base = (ex) => ({ ex, old: false, flip: false, gone: false, absent: false, dx: 0, dy: 0, labelKey: ex.nameKey, unknownLook: null });
  const wrong = [];
  for (const ex of allExhibits) {
    const fa = figureArt(ex, {});
    if ((fa.kind === 'art') !== art.now.includes(ex.id)) wrong.push(ex.id);
    const html = exhibitHtml(base(ex));
    if (art.now.includes(ex.id) ? !html.includes(`src="assets/exhibits/${ex.id}.webp"`) || html.includes('<svg') : !html.includes('<svg') || html.includes('<img')) wrong.push(`${ex.id} html`);
  }
  check('exhibits with a picture use it, the others the silhouette', wrong.length === 0, wrong.join(', '));
  const trex = exOf('trex');
  const old = figureArt(trex, { old: true });
  check('old look with no old picture -> old silhouette', art.old.includes('trex') || (old.kind === 'sil' && old.key === 'trex-upright'));
  const stub = { now: ['trex'], old: ['trex'], unknown: true, rooms: ['preplab'] };
  check('old picture used when listed', figureArt(trex, { old: true }, stub).src === 'assets/exhibits/trex_old.webp');
  check('now picture + old silhouette mix', figureArt(trex, { old: true }, { ...stub, old: [] }).kind === 'sil' && figureArt(trex, {}, { ...stub, old: [] }).kind === 'art');
  // Iguanodon: which old look is out decides the picture (or silhouette)
  const ig = exOf('iguanodon');
  const igStub = { now: ['iguanodon'], old: ['iguanodon'], old2: ['iguanodon'], unknown: false, rooms: [] };
  check('iguanodon old: _old.webp / _old2.webp when listed', figureArt(ig, { old: true, variant: 'old' }, igStub).src === 'assets/exhibits/iguanodon_old.webp' && figureArt(ig, { old: true, variant: 'old2' }, igStub).src === 'assets/exhibits/iguanodon_old2.webp');
  check('iguanodon old2 without its picture -> kangaroo silhouette', figureArt(ig, { old: true, variant: 'old2' }, { ...igStub, old2: [] }).key === 'iguanodon-kangaroo' && figureArt(ig, { old: true, variant: 'old2' }, { now: [], old: [] }).key === 'iguanodon-kangaroo');
  const igView = (id) => viewState(cre, [anomalies.find((a) => a.id === id)]).items.find((i) => i.ex.id === 'iguanodon');
  check('iguanodon view: horn -> old, kangaroo -> old2', igView('iguanodon-horn').old && igView('iguanodon-horn').variant === 'old' && igView('iguanodon-kangaroo').old && igView('iguanodon-kangaroo').variant === 'old2');
  const shown = (id) => figureArt(ig, igView(id));
  check('iguanodon on camera: the look of the anomaly that is out', JSON.stringify(shown('iguanodon-horn')) !== JSON.stringify(shown('iguanodon-kangaroo')) && (art.old2.includes('iguanodon') || shown('iguanodon-kangaroo').key === 'iguanodon-kangaroo'));
  for (const [id, exId, key] of [['apato-skull', 'apatosaurus', 'apatosaurus-skull'], ['mosa-fringe', 'mosasaurus', 'mosasaurus-fringe'], ['plateo-sprawl', 'plateosaurus', 'plateosaurus-sprawl']]) {
    const def = anomalies.find((a) => a.id === id);
    const it = viewState(roomOf(def.room), [def]).items.find((i) => i.ex.id === exId);
    const fa = figureArt(it.ex, it);
    check(`${id}: no picture yet -> its old silhouette`, art.old.includes(exId) ? fa.kind === 'art' : fa.kind === 'sil' && fa.key === key, JSON.stringify(fa));
  }
  const finaleLook = nightConfig(LAST_NIGHT).finale.look;
  check('unknown: picture when listed, else the placeholder', figureArt(trex, { unknownLook: finaleLook }, stub).src === 'assets/exhibits/trex_unknown.webp' && figureArt(trex, { unknownLook: finaleLook }, { ...stub, unknown: false }).key === finaleLook);
  check('room background when listed', roomBackHtml(roomOf('preplab'), stub).includes('assets/rooms/room_lab.webp') && !roomBackHtml(roomOf('jurassic'), stub).includes('url(') && roomBackHtml(roomOf('jurassic'), stub).includes('class="wall"'));

  // pedestal: art has its own, the game draws one only when the exhibit left it
  const night = quietNight(7);
  night.force('trex-upright');
  const view = () => viewState(cre, night.engine.activeIn('cretaceous'), night.engine.absentIn('cretaceous')).items;
  const html = (id) => exhibitHtml(view().find((i) => i.ex.id === id));
  const hasPed = (h) => h.includes('class="pedestal"');
  check('art exhibit: no game pedestal normally', !hasPed(html('iguanodon')) && !hasPed(exhibitHtml(base(exOf('elasmosaurus')))));
  check('art exhibit showing the old silhouette: game pedestal under it', art.old.includes('trex') || (hasPed(html('trex')) && html('trex').includes('<svg')));
  run(night, AT.absent + 5, 'triassic');
  const vanish = anomalies.find((a) => a.effect.type === 'vanish' && art.now.includes(a.exhibit));
  const hasPlinth = (h) => h.includes('class="plinth"') && h.includes('src="assets/exhibits/plinth_empty.webp"');
  check('art exhibit that left: empty plinth picture + plaque stay, figure hidden', night.engine.stageOf('trex-upright') === 'absent' && hasPlinth(html('trex')) && !hasPed(html('trex')) && sceneHtml(view()).includes('class="rail-plaque" data-ex="trex"') && html('trex').includes('figure gone'));
  {
    // the empty plinth picture (memo 27): where each picture has its pedestal drawn
    const PLINTH_IDS = ['coelophysis', 'plateosaurus', 'eoraptor', 'apatosaurus', 'diplodocus', 'brachiosaurus', 'stegosaurus', 'trex', 'iguanodon', 'velociraptor', 'spinosaurus', 'oviraptor'];
    const badBox = PLINTH_IDS.filter((id) => {
      const p = exOf(id) && exOf(id).plinth;
      return !Array.isArray(p) || p.length !== 4 || !p.every((v) => typeof v === 'number' && v >= 0 && v <= 1) || !(p[0] < p[1]) || !(p[2] < p[3]);
    });
    check('plinth: the 12 floor models have [x0, x1, y0, y1] in 0-1, x0 < x1, y0 < y1', badBox.length === 0, badBox.join(', '));
    const offFoot = PLINTH_IDS.filter((id) => exOf(id).plinth && Math.abs(exOf(id).plinth[3] - (1 - exOf(id).foot)) > 0.03);
    check('plinth: its bottom (y1) is the drawn pedestal bottom (1 - foot, within 0.03)', offFoot.length === 0, offFoot.join(', '));
    check('plinth: only on floor models with a picture (not hung, not on a cart)', allExhibits.filter((e) => e.plinth).every((e) => !e.hang && !e.cart && art.now.includes(e.id)));
    check('plinth: the art list has the plinth picture', art.plinth === true);
    // every one of them, when it left: the plinth picture, no plain stand; its box clickable
    const wrongAbsent = [];
    for (const id of PLINTH_IDS) {
      const ex = exOf(id);
      const room = rooms.find((r) => r.exhibits.includes(ex));
      const it = viewState(room, [], [id]).items.find((i) => i.ex.id === id);
      const h = exhibitHtml(it);
      const l = exhibitLayout(it);
      const W = (ex.w / 100) * FEED.w;
      const ok = hasPlinth(h) && !hasPed(h) && h.includes('class="plinth-hit"') && l.plinth && Math.abs(l.plinth.x1 - l.plinth.x0 - W * (ex.plinth[1] - ex.plinth[0])) < 1e-6 && Math.abs(l.plinth.y1 - (l.figure.y0 + W * ex.plinth[3])) < 1e-6;
      if (!ok) wrongAbsent.push(id);
    }
    check('plinth: each of the 12 that left shows the plinth picture over its box', wrongAbsent.length === 0, wrongAbsent.join(', '));
    // vanish: gone pedestal and all; hung model / cart: not either; in place: none
    if (vanish) check(`plinth: not on a vanish (${vanish.id})`, !hasPlinth(exhibitHtml(viewState(roomOf(vanish.room), [vanish]).items.find((i) => i.ex.id === vanish.exhibit))));
    check('plinth: not on a hung model that came down', !exhibitHtml(viewState(roomOf('seasky'), [], ['mosasaurus']).items.find((i) => i.ex.id === 'mosasaurus')).includes('plinth_empty.webp'));
    check('plinth: not on a cart exhibit that left', !exhibitHtml(viewState(roomOf('preplab'), [], ['triceratops-skull']).items.find((i) => i.ex.id === 'triceratops-skull')).includes('plinth_empty.webp'));
    check('plinth: not while the exhibit is on it', !sceneHtml(viewState(cre, []).items).includes('plinth_empty.webp'));
    // an art list without plinth (tests) -> the plain stand as before
    const noPlinth = { ...art, plinth: false };
    const trexGone = view().find((i) => i.ex.id === 'trex');
    check('plinth: art list without it -> the plain stand (.pedestal)', hasPed(exhibitHtml(trexGone, noPlinth)) && !exhibitHtml(trexGone, noPlinth).includes('plinth_empty.webp') && !exhibitLayout(trexGone, noPlinth).plinth);
    const { plinth: _p, ...trexNoBox } = exOf('trex');
    check('plinth: exhibit without a plinth box -> the plain stand', hasPed(exhibitHtml({ ...trexGone, ex: trexNoBox })));
    // its camera look: same filters as the picture (dim + spotlit copy, --shade), inside the figure (scanlines over it)
    const cssP = readFileSync(join(ROOT, 'style.css'), 'utf8');
    check('plinth: camera look like the picture (--art-dim / --art-lit x --shade, spotlight mask)', /\.figure \.plinth-lit \.art \{[^}]*--art-lit\) \* var\(--shade/.test(cssP) && /\.figure \.plinth-lit \{[^}]*mask-image: radial-gradient\(ellipse var\(--spot-size\) at var\(--spot-at\)/.test(cssP) && /<div class="figure[^"]*">[\s\S]*class="plinth"/.test(html('trex')));
    check('plinth: its box takes clicks, visible while the figure is gone', /\.exhibit\.art-ex \.plinth-hit \{ pointer-events: auto; \}/.test(cssP) && /\.figure \.plinth \{[^}]*visibility: visible/.test(cssP));
  }
  check('silhouette exhibit keeps its pedestal; hung ones have none', hasPed(exhibitHtml(base(exOf('skeleton')), { now: [], old: [], unknown: false, rooms: [] })) && !hasPed(exhibitHtml(base(exOf('pteranodon')), { now: [], old: [], unknown: false, rooms: [] })));
  if (vanish) check(`vanish (${vanish.id}) is not "left its pedestal": no game pedestal`, !hasPed(exhibitHtml(viewState(roomOf(vanish.room), [vanish]).items.find((i) => i.ex.id === vanish.exhibit))));

  // hung model: came down -> cut wires stay; vanished -> nothing; floor exhibits never have them
  const wires = (h) => h.includes('class="cut-wires"');
  const sea = roomOf('seasky');
  const hungIn = (defs, absent, id) => exhibitHtml(viewState(sea, defs, absent).items.find((i) => i.ex.id === id));
  check('hung model that came down (absent): cut wires', exOf('mosasaurus').hang === true && wires(hungIn([], ['mosasaurus'], 'mosasaurus')) && hungIn([], ['mosasaurus'], 'mosasaurus').includes('figure gone'));
  check('hung model that came down, without art: cut wires too', wires(exhibitHtml(viewState(sea, [], ['mosasaurus']).items.find((i) => i.ex.id === 'mosasaurus'), { now: [], old: [], unknown: false, rooms: [] })));
  check('hung model that vanished: no wires', !wires(hungIn([anomalies.find((a) => a.id === 'ptera-vanish')], [], 'pteranodon')));
  check('hung model in place / showing its anomaly: no wires', !wires(hungIn([], [], 'mosasaurus')) && !wires(hungIn([anomalies.find((a) => a.id === 'mosa-fringe')], [], 'mosasaurus')));
  check('floor exhibit that came down: no wires', night.engine.stageOf('trex-upright') === 'absent' && !wires(html('trex')));
  const night2 = quietNight(8);
  night2.force('mosa-fringe');
  run(night2, AT.absent + 5, 'triassic');
  check('mosa-fringe left alone: CAM 4 keeps the cut wires', night2.engine.stageOf('mosa-fringe') === 'absent' && feedScene(sea, night2).html.includes('class="cut-wires"'));
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  check('cut wires: still with reduced motion and with "reduce jump scares"', /prefers-reduced-motion: reduce\)\s*\{\s*\.cut-wires i \{ animation: none; \}/.test(css) && /\.reduce-scare \.cut-wires i \{ animation: none; \}/.test(css) && /classList\.toggle\('reduce-scare'/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')));
}
{
  // threat art: old picture blacked out when listed, else the silhouette
  const trex = exOf('trex');
  const stub = { now: ['trex'], old: ['trex'], unknown: false, rooms: [] };
  check('shadow uses the old picture, blacked out', shadowArtHtml(trex, stub).includes('assets/exhibits/trex_old.webp') && shadowArtHtml(trex, stub).includes('blackened') && peekArtHtml(trex, stub).includes('trex_old.webp'));
  check('shadow without an old picture -> silhouette', art.old.includes('trex') || shadowArtHtml(trex).includes('<svg'));
  // archive card pictures (no camera filter): now, and old when it exists
  const card = cards.find((c) => c.id === 'trex-upright');
  check('card pictures: now only', cardArt(card, { ...stub, old: [] }).join() === 'assets/exhibits/trex.webp');
  check('card pictures: now + old', cardArt(card, stub).join() === 'assets/exhibits/trex.webp,assets/exhibits/trex_old.webp');
  check('card pictures: none without art', cardArt(card, { now: [], old: [], unknown: false, rooms: [] }).length === 0);
  // (the Mosasaurus has no picture yet, of now or old: its card has none)
  const hasNowArt = (c) => art.now.includes(allExhibits.find((e) => e.nameKey === c.exhibitKey).id);
  check('every card of an exhibit with a picture shows it', cards.filter(hasNowArt).every((c) => cardArt(c).length >= 1), cards.filter((c) => hasNowArt(c) && cardArt(c).length === 0).map((c) => c.id).join(', '));
  check('card without a picture of now: no pictures', cards.filter((c) => !hasNowArt(c)).every((c) => cardArt(c).length === 0));
  const igStub = { now: ['iguanodon', 'apatosaurus'], old: ['iguanodon', 'apatosaurus'], old2: ['iguanodon'], unknown: false, rooms: [] };
  check('card pictures follow the card: horn -> _old, kangaroo -> _old2', cardArt(cardById('iguanodon-horn'), igStub)[1] === 'assets/exhibits/iguanodon_old.webp' && cardArt(cardById('iguanodon-kangaroo'), igStub)[1] === 'assets/exhibits/iguanodon_old2.webp');
  check('plaque card (bronto-label) shows the picture of now only, not the skull', cardArt(cardById('bronto-label'), igStub).join() === 'assets/exhibits/apatosaurus.webp' && cardArt(cardById('apato-skull'), igStub).length === 2);
}

// ---------- layout: big, in frame, clickable, plaques apart ----------
section('layout');
{
  const inside = (b) => b.x0 >= -0.5 && b.y0 >= -0.5 && b.x1 <= FEED.w + 0.5 && b.y1 <= FEED.h + 0.5;
  const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const out = [];
  const plaqueHits = [];
  const covered = [];
  const states = (room) => [
    { name: 'normal', defs: [] },
    ...anomalies.filter((a) => a.room === room.id && a.exhibit).map((a) => ({ name: a.id, defs: [a] })),
    ...room.exhibits.map((e) => ({ name: `${e.id} absent`, defs: [], absent: [e.id] })),
  ];
  // How much of each item's clickable area is not under something drawn in front of it
  const clickable = (items) => {
    const lay = items.map((it, i) => ({ it, i, l: exhibitLayout(it) }));
    const rail = railLayout(items);
    return lay.map((a) => {
      const { hit } = a.l;
      const front = lay.filter((b) => b !== a && (b.l.z > a.l.z || (b.l.z === a.l.z && b.i > a.i)));
      let all = 0;
      let free = 0;
      for (let x = hit.x0 + 2.5; x < hit.x1; x += 5) {
        for (let y = hit.y0 + 2.5; y < hit.y1; y += 5) {
          all++;
          const p = { x0: x, x1: x + 0.01, y0: y, y1: y + 0.01 };
          // plaques are on the top layer: any plaque covers, models only from in front
          if (!front.some((b) => meets(p, b.l.hit)) && !lay.some((b) => b !== a && b.l.plaque && meets(p, b.l.plaque)) && !rail.some((q) => meets(p, q))) free++;
        }
      }
      return { id: a.it.ex.id + (a.it.copy ? ' copy' : ''), share: all ? free / all : 0 };
    });
  };
  for (const room of rooms.filter((r) => !r.corridor)) {
    for (const st of states(room)) {
      const items = viewState(room, st.defs, st.absent || []).items;
      for (const it of items) {
        const l = exhibitLayout(it);
        if (!inside(l.hit) || l.figure.x0 < -0.5 || l.figure.x1 > FEED.w + 0.5) out.push(`${room.id} ${st.name}: ${it.ex.id}${it.copy ? ' copy' : ''}`);
      }
      for (const p of railLayout(items)) if (!inside(p)) out.push(`${room.id} ${st.name}: plaque of ${p.it.ex.id}${p.it.copy ? ' copy' : ''}`);
      const min = st.name === 'normal' ? 0.45 : 0.25;
      for (const c of clickable(items)) if (c.share < min) covered.push(`${room.id} ${st.name}: ${c.id} ${Math.round(c.share * 100)}%`);
    }
    const baseItems = viewState(room, []).items;
    const base = baseItems.map((it) => ({ it, l: exhibitLayout(it) }));
    const baseRail = railLayout(baseItems);
    for (let i = 0; i < baseRail.length; i++)
      for (let j = i + 1; j < baseRail.length; j++) if (meets(baseRail[i], baseRail[j])) plaqueHits.push(`${baseRail[i].it.ex.id} / ${baseRail[j].it.ex.id}`);
    // big: the exhibits (with their plaques) fill the feed from at most 40 % down to the bottom (not just the lower half)
    const tops = base.map((b) => b.l.hit.y0);
    const bottoms = baseRail.map((p) => p.y1);
    const span = (Math.max(...bottoms) - Math.min(...tops)) / FEED.h;
    check(`${room.id}: exhibits use 60 %+ of the feed height`, Math.min(...tops) <= FEED.h * 0.4 && span >= 0.58, `top ${Math.round(Math.min(...tops))}px, span ${Math.round(span * 100)}%`);
    // depth: further back = higher up and darker
    const floor = room.exhibits.filter((e) => !e.hang);
    const back = floor.filter((e) => e.y < 90);
    const front = floor.filter((e) => e.y >= 90);
    if (floor.length >= 2) {
      check(`${room.id}: a back row and a front row`, back.length >= 1 && front.length >= 1);
      check(`${room.id}: the back row is darker`, back.every((b) => front.every((f) => depthShade(b) < depthShade(f))));
    }
  }
  {
    // the empty plinth picture covers no more of the other exhibits' clickable areas (those drawn in front of it
    // are over it anyway; those behind it lose what it covers) than the plain stand did (memo 27)
    const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    const worse = [];
    for (const room of rooms.filter((r) => !r.corridor)) {
      for (const ex of room.exhibits.filter((e) => e.plinth)) {
        const items = viewState(room, [], [ex.id]).items;
        const it = items.find((i) => i.ex.id === ex.id);
        const l = exhibitLayout(it);
        if (!l.plinth) continue;
        const W = (ex.w / 100) * FEED.w;
        const bottom = (ex.y / 100) * FEED.h;
        // the plain stand: 54 % wide, 7 % of the width high, its left edge at 28 % (centred + 10 % margin)
        const stand = { x0: l.figure.x0 + W * 0.28, x1: l.figure.x0 + W * 0.82, y0: bottom - W * 0.07, y1: bottom };
        for (const o of items.filter((i) => i !== it)) {
          const ol = exhibitLayout(o);
          if (ol.z < l.z) {
            const now = area(l.plinth, ol.hit);
            const before = area(stand, ol.hit);
            if (now > before + 0.02 * (l.plinth.x1 - l.plinth.x0) * (l.plinth.y1 - l.plinth.y0)) worse.push(`${ex.id} over ${o.ex.id}: ${Math.round(now)} vs ${Math.round(before)} px²`);
          }
        }
      }
    }
    check('empty plinth: covers no more of the exhibits behind it than the plain stand did', worse.length === 0, worse.slice(0, 6).join(' | '));
  }
  check('nothing leaves the feed (also shifted / doubled / flipped / absent)', out.length === 0, out.slice(0, 6).join(' | '));
  check('every exhibit keeps enough clickable area', covered.length === 0, covered.slice(0, 6).join(' | '));
  check('plaques do not overlap', plaqueHits.length === 0, plaqueHits.join(' | '));
  // plaques are never hidden behind a model in front: one top layer for all of them
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  const rule = (sel) => ((css.match(new RegExp(`(^|\\n)${sel.replace(/\./g, '\\.')} \\{([^}]*)\\}`)) || [])[2] || '').replace(/\/\*[\s\S]*?\*\//g, '');
  check('plaques on a top layer above every model', /z-index:\s*400/.test(rule('.rail')) && /position:\s*absolute/.test(rule('.rail')) && /z-index:\s*400/.test(rule('.plaque')));
  check('exhibits make no stacking context of their own', !/transform|z-index/.test(rule('.exhibit')) && /z-index:\s*var\(--z/.test(rule('.figure')));
  check('exhibit html: centred by margin, depth in --z', /margin-left:-\d+(\.\d+)?%/.test(exhibitHtml(viewState(cre, []).items[0])) && /--z:\d+/.test(exhibitHtml(viewState(cre, []).items[0])));
  const big = ['trex', 'apatosaurus', 'diplodocus', 'brachiosaurus'].map((id) => exOf(id).w);
  const small = ['eoraptor', 'coelophysis', 'velociraptor', 'oviraptor'].map((id) => exOf(id).w);
  check('sauropods and T. rex are bigger than the small ones', Math.min(...big) > Math.max(...small), `${big} vs ${small}`);
  const hung = allExhibits.filter((e) => e.hang).map((e) => exhibitLayout({ ex: e, dx: 0, dy: 0, labelKey: e.nameKey, old: false, absent: false }));
  check('hung models are in the upper part of the feed', hung.every((l) => l.hit.y0 < FEED.h * 0.5));
  for (const ex of allExhibits.filter((e) => art.now.includes(e.id)))
    check(`${ex.id}: foot / head set for its picture`, typeof ex.foot === 'number' && typeof ex.head === 'number' && ex.foot + ex.head < 0.9);
}

// ---------- plaque rail: every plaque on one band at the bottom, apart from the exhibits and each other ----------
section('plaque rail');
{
  const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  // does the segment (x1,y1)-(x2,y2) pass through the box? (sampled finely; lines are 1 px)
  const crosses = (s, b) => {
    for (let k = 0; k <= 200; k++) {
      const x = s.x1 + ((s.x2 - s.x1) * k) / 200;
      const y = s.y1 + ((s.y2 - s.y1) * k) / 200;
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true;
    }
    return false;
  };
  const gap = RAIL.gap * FEED.w;
  const label = (p) => `${p.it.ex.id}${p.it.copy ? ' copy' : ''}`;
  const guard = nightConfig(LAST_NIGHT).fixtures.map((f) => ({ room: f.room, ex: f.exhibit }));
  const langWas = getLang();
  const bad = { body: [], apart: [], frame: [], order: [], count: [], wall: [], above: [], still: [], dupNext: [] };
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const room of rooms.filter((r) => !r.corridor)) {
      const mine = anomalies.filter((a) => a.room === room.id && a.exhibit);
      const dups = mine.filter((a) => a.effect.type === 'duplicate');
      const labels = mine.filter((a) => a.effect.type === 'label');
      // the longest rewritten text per exhibit, and every duplicate, all at once
      const longest = Object.values(
        labels.reduce((acc, a) => {
          const cur = acc[a.exhibit];
          if (!cur || String(dict[lang][a.effect.labelKey]).length > String(dict[lang][cur.effect.labelKey]).length) acc[a.exhibit] = a;
          return acc;
        }, {}),
      );
      const states = [
        { name: 'normal', defs: [] },
        ...mine.map((a) => ({ name: a.id, defs: [a] })),
        { name: 'all duplicates + longest plaques', defs: [...dups, ...longest.filter((l) => !dups.some((d) => d.exhibit === l.exhibit))] },
        ...room.exhibits.map((e) => ({ name: `${e.id} absent`, defs: [], absent: [e.id] })),
      ];
      const extra = guard.filter((g) => g.room === room.id).map((g) => g.ex);
      const normalAt = {};
      for (const withGuard of extra.length ? [false, true] : [false]) {
        for (const st of states) {
          const tag = `${lang} ${room.id} ${st.name}${withGuard ? ' (night 5)' : ''}`;
          const items = viewState(room, st.defs, st.absent || [], withGuard ? extra : []).items;
          const lays = items.map((it) => ({ it, l: exhibitLayout(it) }));
          const rail = railLayout(items);
          const onRail = items.filter((it) => it.ex.kind !== 'plaque');
          if (rail.length !== onRail.length) bad.count.push(`${tag}: ${rail.length} plaques for ${onRail.length}`);
          for (const p of rail) {
            for (const { it, l } of lays) if (meets(p, l.body)) bad.body.push(`${tag}: plaque of ${label(p)} on ${it.ex.id}${it.copy ? ' copy' : ''}`);
            for (const { it, l } of lays) if (l.plinth && meets(p, l.plinth)) bad.body.push(`${tag}: plaque of ${label(p)} on the empty plinth of ${it.ex.id}`);
            if (p.x0 < 0 || p.x1 > FEED.w || p.y0 < RAIL_TOP || p.y1 > FEED.h) bad.frame.push(`${tag}: ${label(p)}`);
          }
          const byX = [...rail].sort((a, b) => a.x0 - b.x0);
          for (let i = 1; i < byX.length; i++) if (byX[i].x0 < byX[i - 1].x1 + gap - 1e-6) bad.apart.push(`${tag}: ${label(byX[i - 1])} / ${label(byX[i])}`);
          // same order as the exhibits stand, left to right
          for (let i = 1; i < byX.length; i++) if (byX[i].anchor.x < byX[i - 1].anchor.x - 1e-6) bad.order.push(`${tag}: ${label(byX[i - 1])} before ${label(byX[i])}`);
          for (const { it, l } of lays) if (it.ex.kind !== 'plaque' && (l.body.y1 > RAIL_TOP || (l.plinth && l.plinth.y1 > RAIL_TOP))) bad.above.push(`${tag}: ${it.ex.id}`);
          // the wall plaque: on no exhibit and no leader line
          for (const { it, l } of lays.filter((x) => x.it.ex.kind === 'plaque')) {
            for (const o of lays) if (o.it !== it && meets(l.plaque, o.l.body)) bad.wall.push(`${tag}: on ${o.it.ex.id}`);
            for (const p of rail) if (crosses({ x1: (p.x0 + p.x1) / 2, y1: p.y0, x2: p.anchor.x, y2: p.anchor.y }, l.plaque)) bad.wall.push(`${tag}: line of ${label(p)}`);
            for (const p of rail) if (meets(l.plaque, p)) bad.wall.push(`${tag}: on plaque of ${label(p)}`);
          }
          // a duplicate's plaque sits right next to its original's
          for (const d of st.defs.filter((a) => a.effect.type === 'duplicate')) {
            const ids = byX.map(label);
            const a = ids.indexOf(d.exhibit);
            const b = ids.indexOf(`${d.exhibit} copy`);
            if (a < 0 || b < 0 || Math.abs(a - b) !== 1) bad.dupNext.push(`${tag}: ${ids.join(',')}`);
          }
          // a rewritten plaque keeps its place on the rail
          const centre = (p) => Math.round(((p.x0 + p.x1) / 2) * 10) / 10;
          if (st.name === 'normal' && !withGuard) for (const p of rail) normalAt[label(p)] = centre(p);
          if (st.defs.length === 1 && st.defs[0].effect.type === 'label') {
            const p = rail.find((q) => q.it.ex.id === st.defs[0].exhibit);
            if (!p || centre(p) !== normalAt[label(p)] || p.it.labelKey !== st.defs[0].effect.labelKey) bad.still.push(`${tag}: ${p ? centre(p) : '-'} vs ${p ? normalAt[label(p)] : '-'}`);
          }
        }
      }
    }
  }
  setLang(langWas);
  check('rail: no plaque on any exhibit (picture / silhouette / pedestal), en + ja, duplicated / rewritten / absent', bad.body.length === 0, bad.body.slice(0, 6).join(' | '));
  check(`rail: plaques at least ${gap}px apart`, bad.apart.length === 0, bad.apart.slice(0, 6).join(' | '));
  check('rail: plaques inside the feed, on the bottom band', bad.frame.length === 0, bad.frame.slice(0, 6).join(' | '));
  check('rail: plaques in the order the exhibits stand', bad.order.length === 0, bad.order.slice(0, 6).join(' | '));
  check('rail: one plaque per exhibit and per copy', bad.count.length === 0, bad.count.slice(0, 6).join(' | '));
  check('rail: every exhibit ends above the rail', bad.above.length === 0, bad.above.slice(0, 6).join(' | '));
  check('wall plaque: on no exhibit, plaque or leader line', bad.wall.length === 0, bad.wall.slice(0, 6).join(' | '));
  check('rail: a duplicate plaque right next to its original', bad.dupNext.length === 0, bad.dupNext.slice(0, 6).join(' | '));
  check('rail: a rewritten plaque stays where it was', bad.still.length === 0, bad.still.slice(0, 6).join(' | '));
  {
    // the case that started it: night 5 Cretaceous Hall with an extra Velociraptor
    const items = viewState(cre, [anomalies.find((a) => a.id === 'raptor-dup')]).items;
    const rail = railLayout(items);
    const body = (id) => items.filter((it) => it.ex.id === id).map((it) => exhibitLayout(it).body);
    const of = (id) => rail.filter((p) => p.it.ex.id === id);
    const hits = [...of('iguanodon'), ...of('spinosaurus')].filter((p) => [...body('trex'), ...body('velociraptor')].some((b) => meets(p, b)));
    check('Cretaceous Hall: Iguanodon / Spinosaurus plaques clear of T. rex and the Velociraptors', hits.length === 0 && rail.length === 6);
    const two = of('velociraptor');
    check('Cretaceous Hall: two Velociraptor plaques side by side, apart', two.length === 2 && (two[0].x1 + gap <= two[1].x0 + 1e-6 || two[1].x1 + gap <= two[0].x0 + 1e-6));
  }
  // drawing: the band, faint thin leader lines, readable text, plaques that take clicks
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  const rule = (sel) => ((css.match(new RegExp(`(^|\\n)${sel.replace(/\./g, '\\.')} \\{([^}]*)\\}`)) || [])[2] || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const num = (sel, prop) => Number(((rule(sel).match(new RegExp(`(^|[;\\s])${prop}:\\s*(-?[\\d.]+)`)) || [])[2]));
  check('rail band is the bottom 7 % of the feed', /height:\s*7%/.test(rule('.rail-band')) && RAIL.h === 0.07 && Math.abs(RAIL_TOP - FEED.h * 0.93) < 1e-6);
  check('rail plaque text 11 px or more, one line, height as laid out', num('.rail-plaque', 'font-size') >= 11 && /nowrap/.test(rule('.rail-plaque')) && num('.rail-plaque', 'height') === RAIL.plaqueH);
  check('leader lines faint (30 %) and 1 px', num('.rail-lines line', 'opacity') === 0.3 && num('.rail-lines line', 'stroke-width') === 1);
  check('rail inside the scene (camera colour / scanlines fall on it)', sceneHtml(viewState(cre, []).items).includes('class="rail"') && feedScene(cre, quietNight(1)).html.includes('class="rail"'));
  const html = railHtml(viewState(cre, []).items);
  check('rail: one leader line per plaque', (html.match(/<line /g) || []).length === 5 && (html.match(/class="rail-plaque"/g) || []).length === 5);
  for (const ex of cre.exhibits) check(`rail: ${ex.id} plaque carries its exhibit id`, html.includes(`class="rail-plaque" data-ex="${ex.id}"`));
  // a click on a plaque picks its exhibit, and reporting it fixes that exhibit's anomaly
  const fake = (cls, ex) => {
    const el = { dataset: { ex }, closest: (sel) => (sel.split(',').map((s) => s.trim()).includes(cls) ? el : null) };
    return el;
  };
  const picked = pickedExhibit(fake('.rail-plaque', 'oviraptor'));
  check('click on a rail plaque -> its exhibit', PICK.includes('.rail-plaque') && !!picked && picked.dataset.ex === 'oviraptor' && pickedExhibit(fake('.exhibit', 'trex')).dataset.ex === 'trex' && pickedExhibit(fake('.side', 'x')) === null);
  const night = quietNight(41);
  night.force('ovi-label');
  check('report from the rewritten plaque -> fixed', night.report('cretaceous', picked.dataset.ex) === 'fixed');
  check('the feed click uses pickedExhibit', /pickedExhibit\(e\.target\)/.test(readFileSync(join(ROOT, 'src/camera.js'), 'utf8')));
  // the wall / floor (nothing picked) opens the room popup; blocked states open nothing
  const wall = pickedExhibit(fake('.room-bg', 'x'));
  check('wall / floor click -> room popup', wall === null && feedAction(wall) === 'room');
  check('exhibit / plaque / shadow click -> its popup', feedAction(picked) === 'exhibit' && feedAction(pickedExhibit(fake('.exhibit', SHADOW))) === 'exhibit');
  check('wall click while a popup is open -> only closes it', feedAction(null, { popupOpen: true }) === 'close' && feedAction(picked, { popupOpen: true }) === 'exhibit');
  check('locked / NO SIGNAL / daytime record -> nothing opens', feedAction(null, { blocked: true }) === 'close' && feedAction(picked, { blocked: true }) === 'close');
  {
    const camSrc = readFileSync(join(ROOT, 'src/camera.js'), 'utf8');
    check('room popup: "yes" reports the room (exhibit null)', /this\.cb\.onReport\(id === ROOM \? null : id\)/.test(camSrc) && ROOM.startsWith('@') && !rooms.some((r) => r.exhibits.some((e) => e.id === ROOM)));
    check('room popup asks "Report this room?"', /exId === ROOM \? 'report\.room'/.test(camSrc) && dict.en['report.room'] === 'Report this room?' && dict.ja['report.room'] === 'この部屋を報告しますか？');
    check('the wall gets no hover look of its own', !/\.(room-bg|wall|floor)[^{]*:hover/.test(readFileSync(join(ROOT, 'style.css'), 'utf8')));
  }
  // lines at the bottom of the feed stay above the rail
  const railPx = FEED.h * RAIL.h;
  for (const sel of ['.toast', '.card-line', '.cue']) check(`${sel} above the plaque rail`, num(sel, 'bottom') >= railPx, String(num(sel, 'bottom')));
  check('.osd-missing above the plaque rail', /bottom:\s*(\d+)px/.test(css.match(/\.osd-missing \{[^}]*\}/)[0]) && Number(css.match(/\.osd-missing \{[^}]*bottom:\s*(\d+)px/)[1]) >= railPx);
  check('card line above the toast', num('.card-line', 'bottom') >= num('.toast', 'bottom') + 42);
}

// ---------- small fixes: unknown sound, icon ----------
section('unknown sound / icon');
{
  // main.js starts the unknown tone from the 'unknown' event, and ends it on the choice / at dawn
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  const block = main.match(/if \(ev\.type === 'unknown'\) \{([\s\S]*?)\n {6}\}/);
  check('main.js: unknown event -> sound.onUnknown()', !!block && /sound\.onUnknown\(\)/.test(block[1]));
  check('main.js: dawn after the unknown shape -> resetScene', /ev\.type === 'cleared' && night\.unknown\) audio\.resetScene\(\)/.test(main));
  check('main.js: choice -> resetScene before the dawn sound', /choose\(c\)\) \{\s*audio\.resetScene\(\);[^\n]*\n\s*sound\.onEvent\(\{ type: 'cleared' \}\)/.test(main));
  // the same routing on a real night 5: the tone starts once, at 5:30
  const { rec, d } = directed();
  const n5 = nightConfig(5);
  const night = makeNight(4, n5);
  let at = null;
  while (night.state === 'playing' && night.t < (n5.finale.hour / 6) * NIGHT_SECONDS + 5) {
    const evs = night.update(0.25, 'jurassic');
    for (const ev of evs) if (ev.type === 'unknown') {
      d.onUnknown();
      at = night.t;
    }
    d.onEvents(evs.filter((ev) => ev.type !== 'unknown'));
    d.update(0.25, night, 'jurassic');
    for (const a of night.active.filter((a) => a.room !== 'jurassic')) night.report(a.room, a.exhibit);
    if (night.threat) night.report('corridor', SHADOW);
  }
  const plays = rec.calls.filter((c) => c.name === 'playUnknown').length;
  check('night 5: playUnknown once, at the unknown shape', plays === 1 && at !== null && Math.abs(at - (n5.finale.hour / 6) * NIGHT_SECONDS) < 0.3, `${plays} @ ${at}`);
  const off = directed({ on: false });
  off.d.onUnknown();
  check('sound off: no unknown tone', off.rec.calls.length === 0);
  // resetScene (choice / dawn) runs without an AudioContext
  audio.resetScene();
  check('resetScene runs without an AudioContext', audio.audioErrors().length === 0, audio.audioErrors().join(' | '));
}
{
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const m = html.match(/<link[^>]*rel="icon"[^>]*href="([^"]+)"/);
  check('index.html has an icon', !!m);
  const href = m ? m[1] : '';
  check('icon is not an external URL', !!href && !/^(https?:)?\/\//i.test(href) && !href.startsWith('/'), href);
  check('icon file exists', href.startsWith('data:') || files.map(rel).includes(href), href);
}

// ---------- scene render: the same path as the camera (items -> sceneHtml) ----------
section('scene render');
{
  // every room, as Monitor.renderScene draws it: no exception, one element per item
  let sawImg = false;
  let sawSvg = false;
  for (const room of rooms) {
    const dup = anomalies.find((a) => a.room === room.id && a.effect.type === 'duplicate');
    for (const [name, defs] of [['normal', []], ...(dup ? [[dup.id, [dup]]] : [])]) {
      const { items } = viewState(room, defs);
      let html = '';
      let err = '';
      try {
        html = sceneHtml(items);
      } catch (e) {
        err = String(e && e.message);
      }
      check(`scene ${room.id} (${name}): renders without an exception`, !err, err);
      const n = (html.match(/class="exhibit[ "]/g) || []).length;
      check(`scene ${room.id} (${name}): one element per exhibit`, n === items.length, `${n} / ${items.length}`);
      if (html.includes('<img')) sawImg = true;
      if (html.includes('<svg')) sawSvg = true;
    }
  }
  check('scenes include picture exhibits (img)', sawImg);
  check('scenes include silhouette exhibits (svg)', sawSvg);
  const safeScene = (items) => {
    try {
      return sceneHtml(items);
    } catch {
      return '';
    }
  };
  const drawn = rooms.flatMap((r) => [...safeScene(viewState(r, []).items).matchAll(/src="assets\/exhibits\/([\w-]+)\.webp"/g)].map((m) => m[1]));
  check('scenes: all pictures of now are drawn', art.now.every((id) => drawn.includes(id)), art.now.filter((id) => !drawn.includes(id)).join(', '));
}
{
  // a function name passed straight to map / forEach / ... gets (item, index, array).
  // If that function takes a 2nd parameter (often optional, with a default), the index lands there.
  const MAX_PARAMS = { reduce: 2, reduceRight: 2, sort: 2, toSorted: 2 }; // these callbacks take 2 on purpose
  const ALLOW = {
    Boolean: 'built-in, one argument',
    Number: 'built-in, one argument',
    String: 'built-in, one argument',
    clearTimeout: 'built-in, ignores extra arguments',
  };
  const srcFiles = jsFiles.filter((f) => /^(src|data)\//.test(rel(f)));
  const texts = srcFiles.map((f) => [rel(f), readFileSync(f, 'utf8')]);
  // parameter count of a named function defined anywhere in src/ or data/ (null if not found)
  const paramCount = (name) => {
    const re = new RegExp(`(?:function\\s+${name}\\s*\\(|(?:const|let|var)\\s+${name}\\s*=\\s*(?:async\\s*)?(\\(|[A-Za-z_$][\\w$]*\\s*=>))`);
    for (const [, text] of texts) {
      const m = re.exec(text);
      if (!m) continue;
      if (m[1] && m[1] !== '(') return 1; // x => ...
      let i = m.index + m[0].length;
      let depth = 0;
      let count = 0;
      let any = false;
      for (; i < text.length; i++) {
        const c = text[i];
        if ('([{'.includes(c)) depth++;
        else if (')]}'.includes(c)) {
          if (depth === 0) break;
          depth--;
        } else if (c === ',' && depth === 0) count++;
        else if (!/\s/.test(c) && depth === 0) any = true;
        if (depth > 0) any = true;
      }
      return any ? count + 1 : 0;
    }
    return null;
  };
  const bad = [];
  const unknown = [];
  const callRe = /\.(map|flatMap|forEach|filter|find|findIndex|findLast|findLastIndex|some|every|reduce|reduceRight|sort|toSorted)\(\s*([A-Za-z_$][\w$.]*)\s*[,)]/g;
  for (const [file, text] of texts) {
    for (const m of text.matchAll(callRe)) {
      const [, method, name] = m;
      if (ALLOW[name]) continue;
      const n = name.includes('.') ? null : paramCount(name);
      if (n === null) unknown.push(`${file}: .${method}(${name})`);
      else if (n > (MAX_PARAMS[method] || 1)) bad.push(`${file}: .${method}(${name}) takes ${n}`);
    }
  }
  check('no function with 2+ parameters passed bare to map / forEach / ...', bad.length === 0, bad.join(' | '));
  check('bare callbacks are known functions (or allow-listed)', unknown.length === 0, unknown.join(' | '));
  // the checker itself catches the original mistake
  const probe = 'html += items.map(exhibitHtml).join(\'\');';
  const pm = [...probe.matchAll(callRe)][0];
  check('bare-callback check catches items.map(exhibitHtml)', !!pm && pm[2] === 'exhibitHtml' && paramCount('exhibitHtml') === 2);
}

// ---------- pacing and clarity: short nights, kinds per night, daytime record, what it was ----------
section('pacing / clarity');
{
  // 120 s nights: clear at 6:00, the unknown shape of night 5 at 5:30 (110 s)
  const night = makeNight(3);
  while (night.state === 'playing' && night.t < 400) {
    night.update(0.25, 'corridor');
    fixAll(night);
  }
  check('night is 120 s and clears at 6:00', night.state === 'cleared' && Math.abs(night.t - 120) < 1e-6 && formatClock(night.clock) === '06:00', `${night.state} ${night.t}`);
  check('night 5 unknown shape at 110 s (5:30)', Math.abs((nightConfig(5).finale.hour / 6) * NIGHT_SECONDS - 110) < 1e-9 && makeNight(1, nightConfig(5)).finaleAt === 110);
  check('max at once unchanged', nights.map((n) => n.maxActive).join(' ') === '3 3 4 4 5');
}
{
  // the kinds: six, no shift, night by night
  check('ten kinds (four of them from memo 22)', ANOMALY_TYPES.join() === 'old,duplicate,vanish,label,dark,flip,swap,upside,prints,intruder' && NEW_TYPES.join() === 'swap,upside,prints,intruder');
  check('no shift anomaly left in the data', anomalies.every((a) => a.effect.type !== 'shift') && !anomalies.some((a) => /shift/.test(a.id)));
  for (const r of rooms.filter((r) => !r.corridor)) {
    const n = anomalies.filter((a) => a.room === r.id && a.kind === 'plain').length;
    check(`${r.id}: 3+ plain anomalies without shift`, n >= 3, String(n));
  }
  const wantTypes = {
    1: 'old,duplicate,vanish',
    2: 'old,duplicate,vanish,label',
    3: 'old,duplicate,vanish,label,dark,flip',
    4: 'old,duplicate,vanish,label,dark,flip,swap,upside,prints',
    5: 'old,duplicate,vanish,label,dark,flip,swap,upside,prints,intruder',
  };
  for (const n of nights) check(`night ${n.night} types`, Array.isArray(n.types) && ANOMALY_TYPES.filter((x) => n.types.includes(x)).join() === wantTypes[n.night] && n.types.length === wantTypes[n.night].split(',').length, String(n.types));
  check('every type of the data is listed', anomalies.every((a) => ANOMALY_TYPES.includes(a.effect.type)));
  check('label theories (bronto / ovi) only from night 2', ['bronto-label', 'ovi-label'].every((id) => anomalies.find((a) => a.id === id).effect.type === 'label') && !nightConfig(1).types.includes('label') && nightConfig(2).types.includes('label'));
  // each night only spawns its kinds (10 seeds, the player switches cameras and fixes)
  for (const n of nights) {
    const bad = [];
    let count = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const night = makeNight(seed * 13 + n.night, n);
      const view = createRng(seed);
      while (night.state === 'playing') {
        for (const ev of night.update(0.25, view.pick(roomList))) {
          if (ev.type !== 'spawn') continue;
          count++;
          const type = anomalies.find((a) => a.id === ev.id).effect.type;
          if (!n.types.includes(type)) bad.push(`${seed}:${ev.id}`);
        }
        fixAll(night);
        if (night.threat) night.report('corridor', SHADOW);
      }
    }
    check(`night ${n.night}: only its kinds appear (10 seeds)`, bad.length === 0 && count > 0, bad.slice(0, 5).join(', '));
  }
  {
    // night 1 rules with many spawns over a long time: never a plaque, lights or facing
    const busy = { ...n1, scripted: [], spawnMin: 0.5, spawnMax: 0.5, maxActive: 99, theoryRatio: 0.3 };
    const seen = new Set();
    for (let seed = 1; seed <= 10; seed++) {
      const night = makeNight(seed, busy, 1e5);
      const view = createRng(seed + 50);
      while (night.t < 200) {
        for (const ev of night.update(0.25, view.pick(roomList))) if (ev.type === 'spawn') seen.add(anomalies.find((a) => a.id === ev.id).effect.type);
        fixAll(night);
      }
    }
    check('night 1: no plaque / lights / facing even when busy', !seen.has('label') && !seen.has('dark') && !seen.has('flip') && seen.has('old') && seen.has('duplicate') && seen.has('vanish'), [...seen].join());
  }
}
{
  // no list of the kinds anywhere: not on the night start, the side panel, the pause or How to play
  // (the kinds per night stay, unannounced: see the tests above)
  const gone = ['notice.new', 'intro.notice', 'hud.tonight', 'howto.types', 'howto.body', ...ANOMALY_TYPES.map((x) => `howto.type.${x}`)];
  check('no text keys of the kinds lists left', gone.every((k) => !(k in dict.en) && !(k in dict.ja)), gone.filter((k) => k in dict.en || k in dict.ja).join(', '));
  const src = ['src/screens.js', 'src/camera.js', 'src/main.js'].map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
  check('no notice / kinds list rendered (screens, camera, main)', !/noticeHtml|howtoTypesHtml|typesNotice|setNotice|'hud\.tonight'|'intro\.notice'|howto\.type\./.test(src));
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  check('no styles of the kinds lists left', !/\.notice-item|\.new-mark|\.side-notice|\.intro-notice|\.pause-notice|\.howto-types/.test(css));
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    const how = howtoHtml();
    const typeWords = ANOMALY_TYPES.map((x) => dict[lang][`type.${x}`]);
    check(`How to play names no kind of anomaly (${lang})`, typeWords.every((w) => !how.includes(w)), typeWords.filter((w) => how.includes(w)).join(', '));
    // the three rules, in order, and the controls with the Sticky Keys note
    const rules = [...how.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]);
    check(`How to play: the three rules (${lang})`, rules.length === 3 && rules.join('|') === HOWTO_RULES.map((k) => dict[lang][k]).join('|'), rules.join(' | '));
    check(`How to play: title of the board (${lang})`, how.includes(dict[lang]['howto.title']));
    const controls = dict[lang]['howto.controls'].split('\n');
    check(`How to play: four control lines (${lang})`, controls.length === 4 && how.includes('Shift') && how.includes('← →') && how.includes('Space') && how.includes('Esc'));
    check(`How to play: the archive photo line (${lang})`, controls[2] === { en: 'Archive photo: Space (3 per night, 3 seconds each)', ja: '昼の記録：Space（一晩に3回、3秒ずつ）' }[lang] && how.includes(controls[2]), controls[2]);
    check(`How to play: Sticky Keys note (${lang})`, how.includes('Shift') && how.includes(dict[lang]['howto.sticky'].slice(0, 20)));
    check(`pause shows the same board (${lang})`, /howtoHtml\('small'\)/.test(readFileSync(join(ROOT, 'src/screens.js'), 'utf8')));
  }
  setLang('en');
  check('rules as in the memo (en)', ['Watch every camera.', 'If an exhibit is wrong, select it and report it.', 'Do not leave your post before dawn.'].join('|') === HOWTO_RULES.map((k) => dict.en[k]).join('|'));
  check('rules as in the memo (ja)', ['すべてのカメラを見張ること。', '展示に異変を見つけたら、その展示を選んで報告すること。', '夜明けまで、持ち場を離れないこと。'].join('|') === HOWTO_RULES.map((k) => dict.ja[k]).join('|'));
  // the kind words stay: they name what was missed ("Missed: CAM n (kind)")
  const words = { old: '姿が古くなる', duplicate: '1体増える', vanish: 'いなくなる', label: '札が書き換わる', dark: '照明が落ちる', flip: '向きが逆になる', swap: '入れかわる', upside: 'さかさまになる', prints: '足あとが残る', intruder: 'だれかいる' };
  const wordsEn = { old: 'Old shape', duplicate: 'One extra', vanish: 'Missing', label: 'Plaque changed', dark: 'Lights out', flip: 'Facing the wrong way', swap: 'Changed places', upside: 'Upside down', prints: 'Footprints', intruder: 'Someone there' };
  check('kind words kept for the missed note', ANOMALY_TYPES.every((x) => dict.ja[`type.${x}`] === words[x] && dict.en[`type.${x}`] === wordsEn[x]));
  // the night 1 hint stays, only on night 1
  check('hint "Check CAM n" only on night 1', nights.filter((n) => (n.scripted || []).some((s) => s.hintAfter != null)).map((n) => n.night).join() === '1');
}
{
  // the security log hints at what is new, in the guard's words
  const has = (n, en, ja) => logFor(n).en.includes(en) && logFor(n).ja.includes(ja);
  check('log 2: the plaques line', has(2, "Don't trust the plaques either. The names go old as well.", '札も信用するな。ここでは名前まで古くなる。'));
  check(
    'log 3: the lights / facing line',
    has(3, 'If a hall goes dark, something in it does not want to be watched. Also, remember which way each exhibit was facing.', '明かりが消えている部屋では、見られたくないことをしている。それと、展示がどっちを向いていたかも覚えておけ。'),
  );
  check('log 1 unchanged on what gets old', logFor(1).en.includes('the exhibits go old') && logFor(1).ja.includes('ここの展示は、夜のあいだに「古く」なる。'));
}
{
  // countdown to dawn on the side panel (m:ss of real seconds left), the game clock only on the feed
  check('countdown format', ['2:00', '1:47', '1:00', '0:19', '0:00'].join() === [120, 107, 60, 19, 0].map(formatCountdown).join());
  const quietDawn = { ...n1, scripted: [], spawnMin: 1e6, spawnMax: 1e6 };
  const frames = (night, realSeconds, fast) => {
    for (let i = 0; i < Math.round(realSeconds * 60) && night.state === 'playing'; i++) night.update((1 / 60) * fast, 'triassic');
  };
  const a = makeNight(5, quietDawn);
  check('countdown starts at 2:00', formatCountdown(a.remaining) === '2:00' && formatClock(a.clock) === '00:00');
  frames(a, 60, 1);
  check('countdown 1:00 after 60 s (frames)', formatCountdown(a.remaining) === '1:00', formatCountdown(a.remaining));
  const a2 = makeNight(5, quietDawn);
  a2.update(60, 'triassic');
  check('after 60 s: 1:00 left, game clock 03:00 on the feed', formatCountdown(a2.remaining) === '1:00' && formatClock(a2.clock) === '03:00', `${formatCountdown(a2.remaining)} ${formatClock(a2.clock)}`);
  frames(a, 61, 1);
  check('countdown 0:00 at dawn, game clock 06:00', a.state === 'cleared' && formatCountdown(a.remaining) === '0:00' && formatClock(a.clock) === '06:00' && a.progress === 1);
  const b = makeNight(5, quietDawn);
  frames(b, 15, 4);
  check('?fast=4: 15 real seconds -> 1:00 left', formatCountdown(b.remaining) === '1:00', formatCountdown(b.remaining));
  check(`under ${DAWN_SOON} s the countdown is brighter`, DAWN_SOON === 20);
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  check('paused: the night (and the countdown) does not run', /if \(!game\.paused\) \{[\s\S]{0,120}night\.update\(dt \* params\.fast/.test(main));
  const cam = readFileSync(join(ROOT, 'src/camera.js'), 'utf8');
  check('panel shows the countdown, the feed by REC the game clock', /set\('clock', formatCountdown\(left\)\)/.test(cam) && /set\('recTime', formatClock\(night\.clock\)\)/.test(cam) && /const left = night\.remaining/.test(cam));
  check('panel: "until dawn" label and the bar ending at 06:00', /dawn-label/.test(cam) && /dawn-fill/.test(cam) && /<span class="dawn-end">06:00<\/span>/.test(cam) && dict.en['hud.untilDawn'] === 'UNTIL DAWN' && dict.ja['hud.untilDawn'] === '夜明けまで');
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  check('countdown: brighter near dawn, no blinking', /\.clock\.soon \{[^}]*color/.test(css) && !/\.clock\.soon \{[^}]*animation/.test(css));
  // night 5: the countdown goes on while the unknown shape is there; no choice by dawn = left as it is
  const c = makeNight(5, nightConfig(5));
  const guard = (night, until) => {
    while (night.state === 'playing' && night.t < until - 1e-9) {
      night.update(1 / 60, 'corridor');
      if (!night.unknown) fixAll(night);
      if (night.threat) night.report('corridor', SHADOW);
    }
  };
  guard(c, 111);
  const during = c.remaining;
  guard(c, 200);
  check('night 5: countdown runs during the unknown shape, dawn = keep', !!c.unknown && during > 0 && during < 10 && c.state === 'cleared' && c.choice === 'keep' && formatCountdown(c.remaining) === '0:00');
}
{
  // the daytime record photo: the room as it should be, only while held
  const normal = (room, night) => feedScene(room, night, { archive: true }).html;
  const bad = [];
  for (const def of anomalies) {
    const room = rooms.find((r) => r.id === def.room);
    const night = quietNight(31);
    const plain = feedScene(room, night).html;
    night.force(def.id);
    const live = feedScene(room, night);
    check(`${def.id}: the live feed shows it`, live.html !== plain || live.dark);
    check(`${def.id}: start the photo`, night.startArchive(room.id) && night.isArchive(room.id));
    const photo = feedScene(room, night, { archive: night.isArchive(room.id) });
    if (photo.html !== plain || photo.dark || photo.missing) bad.push(def.id);
    night.stopArchive();
    const back = feedScene(room, night, { archive: night.isArchive(room.id) });
    if (back.html !== live.html || back.dark !== live.dark) bad.push(`${def.id} not back`);
  }
  check('photo shows none of the anomalies (old, extra, dark, plaque…), released -> live again', bad.length === 0, bad.join(', '));
  {
    // an exhibit that left its pedestal is on it in the photo
    const night = quietNight(32);
    night.force('trex-upright');
    run(night, AT.absent + 5, 'triassic');
    const live = feedScene(cre, night);
    const photo = feedScene(cre, night, { archive: true });
    check('left its pedestal: live feed empty, photo complete', night.engine.stageOf('trex-upright') === 'absent' && live.missing && live.html.includes('figure gone') && !photo.missing && photo.html === normal(cre, quietNight(1)));
  }
  {
    // the photo does not change how the dark / duplicate html look ("one too many", "lights out")
    const night = quietNight(33);
    night.force('raptor-dup');
    night.force('cretaceous-dark');
    const live = feedScene(cre, night);
    const n = (h) => (h.match(/class="exhibit[ "]/g) || []).length;
    check('dup + dark: live has one more and is dark, photo not', n(live.html) === n(normal(cre, night)) + 1 && live.dark && !feedScene(cre, night, { archive: true }).dark);
  }
  {
    // reports are refused while the photo is on screen
    const night = quietNight(34);
    night.force('coelo-flip');
    night.startArchive('triassic');
    const r = night.report('triassic', 'coelophysis');
    check('no report while the photo is on screen', r === 'archive' && night.found === 0 && night.engine.isActive('coelo-flip') && !night.locked && night.falseReports === 0, r);
    night.stopArchive();
    check('released: the report goes through', night.report('triassic', 'coelophysis') === 'fixed');
  }
  {
    // time keeps going, other rooms keep going, the room in the photo counts as watched
    const spawny = { ...n1, scripted: [], spawnMin: 0.5, spawnMax: 0.5, maxActive: 99, theoryRatio: 0 };
    const a = makeNight(3, spawny, 1e5);
    a.startArchive('triassic');
    const evs = run(a, n1.photoSeconds - 0.1, 'triassic');
    check('photo on screen: the clock runs', Math.abs(a.t - (n1.photoSeconds - 0.1)) < 1e-6 && a.isArchive('triassic'));
    check('photo on screen: nothing appears in that room', evs.filter((e) => e.type === 'spawn' && e.room === 'triassic').length === 0);
    check('photo on screen: other rooms get anomalies', evs.some((e) => e.type === 'spawn' && e.room !== 'triassic'));
    const b = quietNight(35);
    b.force('trex-upright');
    b.force('coelo-flip');
    run(b, AT.absent - 1, 'corridor');
    b.startArchive('triassic');
    run(b, 2, 'triassic');
    check('photo on screen: an exhibit elsewhere still comes down', b.engine.stageOf('trex-upright') === 'absent' && b.isArchive('triassic'));
    check('photo on screen: the room in the photo counts as watched (its anomaly stays)', b.engine.isActive('coelo-flip') && b.engine.stageOf('coelo-flip') === 'anomaly');
  }
  {
    // one press: photoSeconds of the photo, then the live feed by itself; one use spent as it starts
    const night = quietNight(38);
    night.force('coelo-flip');
    check('3 uses at the start of the night', night.photosLeft === 3 && night.archiveUses === 0);
    check('one press: the photo starts, one use spent', night.startArchive('triassic') && night.isArchive('triassic') && night.photosLeft === 2);
    check('time bar full as it starts', Math.abs(night.archiveShare - 1) < 1e-9);
    run(night, 1.5, 'triassic');
    check('time bar halfway at 1.5 s', Math.abs(night.archiveShare - 0.5) < 0.02, night.archiveShare);
    check('pressed again while on screen: nothing (no use, no longer)', night.startArchive('triassic') === false && night.photosLeft === 2 && Math.abs(night.archiveLeft - 1.5) < 0.02);
    check('no report while the photo is on screen', night.report('triassic', 'coelophysis') === 'archive' && night.found === 0);
    const ev = run(night, 1.4, 'triassic');
    check('still on just before 3 s', night.isArchive('triassic') && !ev.some((e) => e.type === 'archiveEnd'));
    const end = run(night, 0.2, 'triassic');
    check('after 3 s: back to the live feed by itself', !night.isArchive('triassic') && night.archiveRoom === null && end.some((e) => e.type === 'archiveEnd') && night.archiveShare === 0);
    check('after it: the report goes through', night.report('triassic', 'coelophysis') === 'fixed');
    // fourth press: nothing
    check('second use', night.startArchive('triassic') && night.photosLeft === 1);
    run(night, 3.1, 'triassic');
    check('third use', night.startArchive('jurassic') && night.photosLeft === 0);
    run(night, 3.1, 'jurassic');
    check('fourth press: no photo', night.startArchive('triassic') === false && !night.isArchive('triassic') && night.photosLeft === 0 && night.archiveUses === 3);
    check('duty: 3 uses this night', night.duty.archiveUses === 3);
    // a new night (or the same night played again) starts with 3 again
    check('next night / retry: 3 again', makeNight(38, nightConfig(2)).photosLeft === 3 && quietNight(38).photosLeft === 3);
  }
  {
    // where it cannot be used, nothing is spent; switching cameras ends it, the use is not given back
    const night = quietNight(39);
    check('CAM 6: no photo, no use spent', night.startArchive('corridor') === false && night.photosLeft === 3);
    night.forceSignalLoss('jurassic', 5);
    check('NO SIGNAL: no photo, no use spent', night.startArchive('jurassic') === false && night.photosLeft === 3);
    night.startArchive('triassic');
    run(night, 0.5, 'seasky');
    check('switching cameras ends the photo, the use stays spent', night.archiveRoom === null && night.photosLeft === 2);
    const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
    check('main.js: paused -> pressing does nothing (canControl)', /function pressArchive\(\) \{[\s\S]{0,120}!canControl\(\)/.test(main));
    check('main.js: camera switch ends the photo', /function selectCam[\s\S]{0,300}game\.night\.stopArchive\(\)/.test(main));
  }
  {
    // the button: uses left, greyed when none are left or where it cannot be used
    const night = quietNight(41);
    for (const lang of ['en', 'ja']) {
      setLang(lang);
      const s = archiveButtonState(night, 'triassic');
      check(`button text with 3 left (${lang})`, s.text === { en: 'Archive photo — 3 left', ja: '昼の記録　残り 3' }[lang] && !s.off && !s.on, s.text);
      check(`button: no "hold" in it (${lang})`, !/hold|長押し/i.test(dict[lang]['hud.archive']));
    }
    setLang('ja');
    night.startArchive('triassic');
    const on = archiveButtonState(night, 'triassic');
    check('button while shown: pressed, 2 left', on.on && !on.off && on.text === '昼の記録　残り 2');
    check('button on CAM 6: greyed', archiveButtonState(night, 'corridor').off);
    night.stopArchive();
    night.startArchive('triassic');
    night.stopArchive();
    night.startArchive('triassic');
    night.stopArchive();
    const zero = archiveButtonState(night, 'triassic');
    check('button with none left: greyed, 残り 0', zero.off && !zero.on && zero.text === '昼の記録　残り 0', zero.text);
    setLang('en');
  }
  {
    // not on CAM 6, not with NO SIGNAL, not while locked; it ends when the camera changes or fails
    const night = quietNight(36);
    check('photo: not on the corridor camera', !night.canArchive('corridor') && night.startArchive('corridor') === false && night.archiveRoom === null);
    night.forceSignalLoss('jurassic', 5);
    check('photo: not with NO SIGNAL', night.startArchive('jurassic') === false && night.photosLeft === 3);
    check('photo: other rooms fine meanwhile', night.startArchive('triassic') === true);
    run(night, 0.25, 'seasky');
    check('photo ends when the room on screen changes', night.archiveRoom === null);
    night.startArchive('preplab');
    night.forceSignalLoss('preplab', 5);
    const ev = run(night, 0.25, 'preplab');
    check('photo ends when that camera loses its signal', night.archiveRoom === null && ev.some((e) => e.type === 'archiveEnd'));
    const l = quietNight(37);
    l.report('triassic', 'coelophysis');
    check('photo: not while the cameras are locked', l.locked && l.startArchive('triassic') === false && l.photosLeft === 3);
  }
  {
    // the monitor's photo look: label top left, no REC / scanlines, grey not blue-green
    const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
    check('photo css: no REC / scanlines', /\.feed\.archive \.osd-rec, \.feed\.archive \.scanlines/.test(css) && /\.feed\.archive \.osd-archive \{ display: block; \}/.test(css));
    check('photo css: grey tint instead of the camera colour', /\.feed\.archive \.tint \{ background: #d8d6cc/.test(css) && /\.feed\.archive \{[^}]*--art-tone: sepia\(0\.08\)/.test(css));
    check('photo label text', dict.ja['osd.archive'] === '記録写真' && dict.en['osd.archive'] === 'ARCHIVE PHOTO');
    const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
    check('main.js: one Space press -> photo, key repeat does not press again', /code === 'Space'[\s\S]{0,300}if \(!e\.repeat\) pressArchive\(\)/.test(main));
    check('main.js: letting go of Space does not end the photo', !/setArchive/.test(main) && !/addEventListener\('keyup'[\s\S]{0,200}stopArchive/.test(main));
    const cam = readFileSync(join(ROOT, 'src/camera.js'), 'utf8');
    check('camera.js: the button works with one click (tap), no hold', /archiveBtn\.addEventListener\('click'[\s\S]{0,120}onArchive\(\)/.test(cam) && !/'pointerup'|'pointerdown'/.test(cam));
    check('camera.js: time bar by the ARCHIVE PHOTO label', /osd-archive"><span class="osd-archive-label"><\/span><span class="archive-time"><span class="archive-time-fill">/.test(cam) && /\.archive-time-fill \{[^}]*height/.test(css));
  }
}
{
  // the one line after a right report, for every kind, in both languages
  for (const type of ANOMALY_TYPES) {
    const key = explainKey({ effect: { type } });
    check(`explain line for ${type}`, key in dict.en && key in dict.ja && dict.en[key].length > 0 && dict.ja[key].length > 0);
  }
  check('explain lines as in the memo', dict.ja['explain.old'] === '古い学説の姿に戻っていました' && dict.en['explain.flip'] === 'It was facing the wrong way.' && dict.ja['explain.label'] === '札が書き換えられていました');
  // short enough for one line on the 1000 px feed (16 px)
  const long = ANOMALY_TYPES.filter((x) => dict.en[`explain.${x}`].length > 100 || dict.ja[`explain.${x}`].length > 50);
  check('explain lines fit one line', long.length === 0, long.join());
  // missed: "Missed: CAM n (kind)"
  check('missed text', dict.ja['hud.missed'] === '見逃し：CAM {n}（{type}）' && dict.en['hud.missed'].includes('{n}') && dict.en['hud.missed'].includes('{type}'));
  const night = quietNight(40);
  night.force('ptera-vanish');
  const ev = run(night, n1.plainMissAfter + 1, 'corridor').find((e) => e.type === 'missed');
  check('missed event tells the room and anomaly (for the warning)', !!ev && ev.room === 'seasky' && ev.id === 'ptera-vanish');
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  check('main.js: fixed -> explain line after the sweep, before the card', /showLine\(t\(explainKey\(game\.night\.lastDef\)\), 2000, SWEEP_MS\);\s*openCards\(\)/.test(main));
  check('main.js: missed -> noteMissed', /noteMissed\(t\('hud\.missed'/.test(main));
}

// ---------- new kinds (memo 22): changed places, upside down, footprints, someone standing ----------
section('new kinds');
{
  const by = (id) => anomalies.find((a) => a.id === id);
  const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  // the eleven, where they are
  const want = {
    'triassic-swap': 'triassic swap', 'jurassic-swap': 'jurassic swap', 'cretaceous-swap': 'cretaceous swap',
    'elasmo-upside': 'seasky upside', 'ptera-upside': 'seasky upside',
    'triassic-prints': 'triassic prints', 'jurassic-prints': 'jurassic prints', 'cretaceous-prints': 'cretaceous prints',
    'jurassic-intruder': 'jurassic intruder', 'cretaceous-intruder': 'cretaceous intruder', 'preplab-intruder': 'preplab intruder',
  };
  const got = Object.keys(want).map((id) => (by(id) ? `${by(id).room} ${by(id).effect.type}` : '-'));
  check('the eleven new anomalies, their rooms and kinds', got.join('|') === Object.values(want).join('|'), got.join('|'));
  check('new anomalies are all plain', Object.keys(want).every((id) => by(id).kind === 'plain'));
  check('only the eleven are of the new kinds', anomalies.filter((a) => NEW_TYPES.includes(a.effect.type)).length === 11);
  const pairs = ['triassic-swap', 'jurassic-swap', 'cretaceous-swap'].map((id) => `${by(id).exhibit}-${by(id).effect.with}`).join();
  check('swap pairs (Jurassic: the back row, the Diplodocus would leave the feed)', pairs === 'coelophysis-eoraptor,apatosaurus-brachiosaurus,velociraptor-oviraptor', pairs);
  check('footprints come from the Plateosaurus / Brachiosaurus / Spinosaurus', ['triassic-prints', 'jurassic-prints', 'cretaceous-prints'].map((id) => by(id).effect.from).join() === 'plateosaurus,brachiosaurus,spinosaurus');
  check('upside down: hung models only', anomalies.filter((a) => a.effect.type === 'upside').every((a) => exOf(a.exhibit).hang === true));
  {
    // the Diplodocus / Stegosaurus pair of the memo would not fit: it leaves the feed
    const jur = roomOf('jurassic');
    const fake = { ...by('jurassic-swap'), exhibit: 'diplodocus', effect: { type: 'swap', with: 'stegosaurus' } };
    const it = viewState(jur, [fake]).items.find((i) => i.ex.id === 'diplodocus');
    check('Diplodocus <-> Stegosaurus would leave the feed (why the Jurassic pair changed)', exhibitLayout(it).figure.x1 > FEED.w);
  }
}
{
  // swap: the models change places, the plaques stay; either one fixes both; both are busy
  for (const id of ['triassic-swap', 'jurassic-swap', 'cretaceous-swap']) {
    const def = anomalies.find((a) => a.id === id);
    const room = roomOf(def.room);
    const a = exOf(def.exhibit);
    const b = exOf(def.effect.with);
    const items = viewState(room, [def]).items;
    const ia = items.find((i) => i.ex.id === a.id);
    const ib = items.find((i) => i.ex.id === b.id);
    check(`${id}: each model stands where the other stood (x and y)`, ia.ex.x + ia.dx === b.x && ia.ex.y + ia.dy === b.y && ib.ex.x + ib.dx === a.x && ib.ex.y + ib.dy === a.y);
    check(`${id}: each keeps its own size`, exhibitLayout(ia).figure.x1 - exhibitLayout(ia).figure.x0 === (a.w / 100) * FEED.w);
    check(`${id}: depth (darkness) of where it stands now`, exhibitHtml(ia).includes(`--shade:${depthShade(b)}`) && exhibitHtml(ib).includes(`--shade:${depthShade(a)}`));
    const centre = (p) => Math.round(((p.x0 + p.x1) / 2) * 10) / 10;
    const normal = railLayout(viewState(room, []).items);
    const swapped = railLayout(items);
    const same = normal.every((p) => {
      const q = swapped.find((x) => x.it.ex.id === p.it.ex.id);
      return q && centre(q) === centre(p) && q.anchor.x === p.anchor.x && q.anchor.y === p.anchor.y && q.it.labelKey === p.it.labelKey;
    });
    check(`${id}: the plaques stay where they were, with their own names and leader lines`, same && swapped.length === normal.length);
    for (const which of [a.id, b.id]) {
      const night = quietNight(51);
      night.force(id);
      check(`${id}: reporting ${which} fixes both`, night.report(def.room, which) === 'fixed' && night.lastDef.id === id && night.active.length === 0 && explainKey(night.lastDef) === 'explain.swap');
    }
    const e = new AnomalyEngine({ rooms, anomalies, config: quiet, seed: 1 });
    e.force(id, 0);
    check(`${id}: both exhibits are busy while it is out`, e.exhibitBusy(def.room, a.id) && e.exhibitBusy(def.room, b.id));
    const others = anomalies.filter((x) => x.room === def.room && x.id !== id && (occupies(x).includes(a.id) || occupies(x).includes(b.id)));
    check(`${id}: nothing else goes on either model`, others.length >= 2 && others.every((x) => e.force(x.id, 0) === null), others.map((x) => x.id).join());
    // the other way round: an anomaly on the partner keeps the swap out
    const e2 = new AnomalyEngine({ rooms, anomalies, config: quiet, seed: 1 });
    const onPartner = anomalies.find((x) => x.room === def.room && x.exhibit === b.id && x.id !== id);
    e2.force(onPartner.id, 0);
    check(`${id}: not while its partner has an anomaly (${onPartner.id})`, e2.force(id, 0) === null);
  }
  // a rewritten plaque is only a plaque: the plaques of a swap read their own names
  check('swap: the plaque left behind names the other model (Velociraptor plaque over the Oviraptor)', (() => {
    const items = viewState(cre, [anomalies.find((a) => a.id === 'cretaceous-swap')]).items;
    const raptor = items.find((i) => i.ex.id === 'velociraptor');
    const ovi = items.find((i) => i.ex.id === 'oviraptor');
    const rail = railLayout(items);
    const plaque = rail.find((p) => p.it.ex.id === 'velociraptor');
    return raptor.labelKey === 'ex.velociraptor' && Math.abs(plaque.anchor.x - exhibitLayout(ovi).anchor.x) > 100 && Math.abs((ovi.ex.x + ovi.dx) / 100 * FEED.w - plaque.anchor.x) < 1e-6;
  })());
}
{
  // upside down: turned about the model itself (same clickable area), rods and all
  for (const id of ['elasmo-upside', 'ptera-upside']) {
    const def = anomalies.find((a) => a.id === id);
    const room = roomOf(def.room);
    const it = viewState(room, [def]).items.find((i) => i.ex.id === def.exhibit);
    const plain = viewState(room, []).items.find((i) => i.ex.id === def.exhibit);
    check(`${id}: drawn upside down`, it.upside && exhibitHtml(it).includes('class="figure upside"') && !exhibitHtml(plain).includes('upside'));
    check(`${id}: clickable where it hangs`, JSON.stringify(exhibitLayout(it).hit) === JSON.stringify(exhibitLayout(plain).hit));
    const night = quietNight(52);
    night.force(id);
    check(`${id}: reporting it fixes it`, night.report(def.room, def.exhibit) === 'fixed' && explainKey(night.lastDef) === 'explain.upside');
  }
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  check('upside css: turned over (scaleY) about the model, between head and foot', /\.figure\.upside \{ transform: scaleY\(-1\); transform-origin: 50% calc\(\(var\(--head, 0\.06\) \+ 1 - var\(--foot, 0\.06\)\) \* 50%\); \}/.test(css));
}
{
  // footprints and the figure: their own pressable element, on nothing else, not fixed by the room report
  const by = (id) => anomalies.find((a) => a.id === id);
  const marks = anomalies.filter((a) => MARK_TYPES.includes(a.effect.type));
  check('six footprints / figure anomalies', marks.length === 6);
  const fake = (cls, ex) => {
    const el = { dataset: { ex }, closest: (sel) => (sel.split(',').map((s) => s.trim()).includes(cls) ? el : null) };
    return el;
  };
  check('a click on footprints / a figure picks it', PICK.includes('.extra') && !/\.mark\b/.test(PICK) && pickedExhibit(fake('.extra', MARK.prints)).dataset.ex === MARK.prints && feedAction(pickedExhibit(fake('.extra', MARK.intruder))) === 'exhibit');
  for (const def of marks) {
    const room = roomOf(def.room);
    const night = quietNight(53);
    night.force(def.id);
    const html = feedScene(room, night).html;
    const cls = def.effect.type === 'prints' ? 'extra prints' : 'extra intruder';
    check(`${def.id}: drawn as its own element`, html.includes(`<div class="${cls}" data-ex="${def.exhibit}"`) && (html.match(/class="extra /g) || []).length === 1);
    check(`${def.id}: not the title's .mark (20261118-museum-26)`, !/class="[^"]*\bmark\b/.test(html));
    check(`${def.id}: not in the daytime record`, !feedScene(room, night, { archive: true }).html.includes('class="extra'));
    check(`${def.id}: the room report does not fix it`, night.report(def.room, null) === 'none' && night.engine.isActive(def.id));
    const n2 = quietNight(54);
    n2.force(def.id);
    check(`${def.id}: reporting it fixes it`, n2.report(def.room, def.exhibit) === 'fixed' && n2.active.length === 0 && explainKey(n2.lastDef) === `explain.${def.effect.type}`);
    // with the lights out: the room report fixes the dark, then the mark is still there
    const n3 = quietNight(55);
    n3.force(`${def.room}-dark`);
    n3.force(def.id);
    check(`${def.id}: in a dark room the room report fixes only the dark`, n3.report(def.room, null) === 'fixed' && n3.lastDef.effect.type === 'dark' && n3.report(def.room, null) === 'none' && n3.engine.isActive(def.id));
  }
  {
    // footprints: 6-8 three-toed prints from beside the pedestal, the exhibit itself unchanged
    for (const def of marks.filter((a) => a.effect.type === 'prints')) {
      const l = markLayout(def);
      const room = roomOf(def.room);
      const from = exhibitLayout(viewState(room, []).items.find((i) => i.ex.id === def.effect.from));
      const first = l.prints[0];
      const last = l.prints[l.prints.length - 1];
      check(`${def.id}: 6-8 prints`, l.prints.length >= 6 && l.prints.length <= 8 && TRAIL.count === l.prints.length);
      check(`${def.id}: from beside the pedestal of ${def.effect.from}`, Math.hypot(first.x - from.anchor.x, first.y - from.anchor.y) < 60, `${Math.round(first.x)},${Math.round(first.y)} vs ${Math.round(from.anchor.x)},${Math.round(from.anchor.y)}`);
      check(`${def.id}: heading right and to the front (the way out)`, last.x > first.x && last.y > first.y);
      check(`${def.id}: the exhibit stays on its pedestal, as it was`, sceneHtml(viewState(room, [def]).items) === sceneHtml(viewState(room, []).items));
      check(`${def.id}: three toes and a heel per print`, (marksHtml([def]).match(/<ellipse /g) || []).length === l.prints.length && (marksHtml([def]).match(/<path /g) || []).length === l.prints.length);
    }
    for (const def of marks.filter((a) => a.effect.type === 'intruder')) {
      const { box, hit } = markLayout(def);
      check(`${def.id}: about 20 % of the feed tall`, Math.abs(box.y1 - box.y0 - 0.2 * FEED.h) < 1e-6 && FIGURE.h === 0.2);
      // 20261118-museum-29: standing on the floor at the back, not up on a balcony / the ceiling
      check(`${def.id}: feet 62-78 % down the feed (on the floor at the back)`, box.y1 >= 0.62 * FEED.h && box.y1 <= 0.78 * FEED.h, `${((box.y1 / FEED.h) * 100).toFixed(1)} %`);
      check(`${def.id}: its top below 35 % of the feed (not on a balcony / the ceiling)`, box.y0 > 0.35 * FEED.h, `${((box.y0 / FEED.h) * 100).toFixed(1)} %`);
      check(`${def.id}: clickable from the head down to the feet (only the feet left out)`, hit.y0 === box.y0 && hit.x0 === box.x0 && hit.x1 === box.x1 && hit.y1 < box.y1 && hit.y1 - hit.y0 >= 0.8 * (box.y1 - box.y0));
      const html = marksHtml([def]);
      check(`${def.id}: drawn whole, the click box inside it`, html.includes(`height:${Math.round((box.y1 - box.y0) * 10) / 10}px`) && html.includes(`<i class="hit" style="height:${Math.round((hit.y1 - hit.y0) * 10) / 10}px">`));
    }
    check('the figure: a person (head, shoulders, two arms, two legs)', /<ellipse [^>]*\/>/.test(marksHtml([by('preplab-intruder')])) && /L3 52[^"]*L29 52/.test(marksHtml([by('preplab-intruder')])) && /L10\.5 97[^"]*L19\.5 97/.test(marksHtml([by('preplab-intruder')])));
    check('the prep lab figure stays in front of the shelves', by('preplab-intruder').effect.x === 39 && by('preplab-intruder').effect.y === 67.5);
    const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
    check('marks css: under every model, pressable, the figure darker than behind it', /\.extra \{ position: absolute; z-index: 1; cursor: pointer; \}/.test(css) && /\.extra\.intruder svg \{\s*fill: #030505;\s*fill-opacity: var\(--intruder-opacity\);/.test(css) && /\.extra\.prints ellipse \{ fill: rgba\(150, 178, 166/.test(css));
    {
      // 20261118-museum-29: its numbers in one place (CSS variables), tuned on screen
      const v = (name) => (css.match(new RegExp(`--intruder-${name}: ([^;]+);`)) || [])[1];
      const op = parseFloat(v('opacity'));
      check('the figure: opacity 0.5 or more (it can be noticed)', op >= 0.5 && op < 1, v('opacity'));
      check('the figure: lighter on hover', parseFloat(v('hover')) > op && /\.extra\.intruder:hover svg \{ fill-opacity: var\(--intruder-hover\); \}/.test(css));
      check('the figure: blurred less than before (under 0.8px)', parseFloat(v('blur')) > 0 && parseFloat(v('blur')) < 0.8 && /filter: blur\(var\(--intruder-blur\)\)/.test(css));
      const rim = (v('rim') || '').match(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/);
      check('the figure: a faint light grey-green edge, 1px (does not glow)', !!rim && +rim[2] > +rim[1] && +rim[4] > 0 && +rim[4] <= 0.25 && v('rim-w') === '1px' && /stroke: var\(--intruder-rim\)/.test(css) && /paint-order: stroke/.test(css), v('rim'));
      check('the figure: only its click box takes clicks', /\.extra\.intruder \{[^}]*pointer-events: none;/.test(css) && /\.extra\.intruder \.hit \{[^}]*pointer-events: auto;/.test(css));
      const breath = css.match(/@keyframes intruder-breath \{([^@]*?\})\s*\}/);
      check('the figure: breathes, 1px, every 6 s (only that)', /\.extra\.intruder svg \{[^}]*animation: intruder-breath 6s /.test(css) && !!breath && /translateY\(-1px\)/.test(breath[1]) && !/translateY\(-?[2-9]/.test(breath[1]) && !/translateX|scale|rotate|opacity/.test(breath[1]));
      check('the figure: still with reduced motion and with "reduce jump scares"', /\.reduce-scare \.extra\.intruder svg \{ animation: none; \}/.test(css) && /prefers-reduced-motion: reduce\)\s*\{\s*\.extra\.intruder svg \{ animation: none; \}/.test(css));
    }
    check('marks: no animation but the breathing of the figure (they never move)', !/\.extra[^{]*\{[^}]*animation(?!: (none|intruder-breath 6s ))/.test(css));
    check('title ending marks: not placed absolutely (20261118-museum-26)', !/(^|\})\s*\.mark\s*\{[^}]*position/.test(css));
  }
  {
    // 20261118-museum-26: no class defined bare twice (".name {" at the top level), so two features cannot
    // take the same name by accident. Rules inside @media, html.touch ... and compound selectors are not counted.
    const css = readFileSync(join(ROOT, 'style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const seen = new Map();
    let depth = 0;
    let sel = '';
    for (const ch of css) {
      if (ch === '{') {
        const s = sel.trim();
        if (depth === 0 && /^\.[\w-]+$/.test(s)) seen.set(s, (seen.get(s) || 0) + 1);
        depth++;
        sel = '';
      } else if (ch === '}') {
        depth--;
        sel = '';
      } else if (ch === ';' && depth === 0) {
        sel = '';
      } else sel += ch;
    }
    const twice = [...seen].filter(([, n]) => n > 1).map(([s, n]) => `${s} x${n}`);
    check('style.css: no bare class rule defined twice', seen.size > 50 && twice.length === 0, twice.join(', '));
  }
  {
    // on no exhibit's clickable area, wall plaque or the plaque rail: every room, en / ja, PC / touch,
    // with each anomaly that can be out with it, each exhibit gone, and the night 5 guard plaque
    const guard = nightConfig(LAST_NIGHT).fixtures.map((f) => ({ room: f.room, ex: f.exhibit }));
    const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    const langWas = getLang();
    const bad = [];
    let cases = 0;
    for (const touch of [false, true]) {
      setTouchLayout(touch);
      for (const lang of ['en', 'ja']) {
        setLang(lang);
        for (const def of marks) {
          const room = roomOf(def.room);
          const hit = markLayout(def).hit;
          const states = [
            { name: 'normal', defs: [] },
            ...anomalies.filter((a) => a.room === room.id && a.id !== def.id && !clash(a, def)).map((a) => ({ name: a.id, defs: [a] })),
            ...room.exhibits.map((e) => ({ name: `${e.id} absent`, defs: [], absent: [e.id] })),
          ];
          const extra = guard.filter((g) => g.room === room.id).map((g) => g.ex);
          for (const withGuard of extra.length ? [false, true] : [false]) {
            for (const st of states) {
              cases++;
              const tag = `${touch ? 'touch' : 'PC'} ${lang} ${def.id} + ${st.name}${withGuard ? ' (night 5)' : ''}`;
              const v = viewState(room, [...st.defs, def], st.absent || [], withGuard ? extra : []);
              for (const it of v.items) {
                const l = exhibitLayout(it);
                if (meets(hit, l.hit)) bad.push(`${tag}: on ${it.ex.id}${it.copy ? ' copy' : ''}`);
                if (l.plaque && meets(hit, l.plaque)) bad.push(`${tag}: on the wall plaque`);
              }
              for (const p of railLayout(v.items)) if (meets(hit, p)) bad.push(`${tag}: on the plaque of ${p.it.ex.id}`);
              for (const m of v.marks) if (m !== def && meets(hit, markLayout(m).hit)) bad.push(`${tag}: on ${m.id}`);
            }
          }
          if (hit.y1 > railTop() || hit.x0 < 0 || hit.x1 > FEED.w || hit.y0 < 0) bad.push(`${touch ? 'touch' : 'PC'} ${def.id}: out of the feed or on the rail band`);
        }
      }
    }
    setTouchLayout(false);
    setLang(langWas);
    check(`footprints / figure on no exhibit, wall plaque, plaque or rail band (${cases} cases)`, bad.length === 0 && cases > 300, bad.slice(0, 6).join(' | '));
    check('footprints and the figure of one room can be out together', !clash(by('jurassic-prints'), by('jurassic-intruder')) && !clash(by('cretaceous-prints'), by('cretaceous-intruder')));
  }
  {
    // never with a model that moved or was added in the same room (it could stand on them)
    const e = new AnomalyEngine({ rooms, anomalies, config: quiet, seed: 1 });
    e.force('eoraptor-dup', 0);
    check('footprints wait while a model is added in the room', e.force('triassic-prints', 0) === null);
    const e2 = new AnomalyEngine({ rooms, anomalies, config: quiet, seed: 1 });
    e2.force('jurassic-intruder', 0);
    check('a swap waits while someone stands in the room', e2.force('jurassic-swap', 0) === null && !!e2.force('jurassic-prints', 0));
    const e3 = new AnomalyEngine({ rooms, anomalies, config: quiet, seed: 1 });
    e3.force('triassic-prints', 0);
    check('footprints keep their exhibit busy (it stays on its pedestal)', e3.exhibitBusy('triassic', 'plateosaurus') && e3.force('plateo-vanish', 0) === null && !!e3.force('coelo-flip', 0));
    check('clash is only within a room', !clash(by('triassic-prints'), by('raptor-dup')));
  }
}
{
  // the nights: none of the new kinds on nights 1-3; night 4 swap / upside / prints; night 5 the figure too.
  // Nights 4 and 5 show at least two of the new kinds (the player fixes everything).
  const seen = { 4: new Set(), 5: new Set() };
  const short = [];
  for (const n of [1, 2, 3]) check(`night ${n}: none of the new kinds allowed`, NEW_TYPES.every((x) => !nightConfig(n).types.includes(x)) && !nightConfig(n).newKinds);
  check('night 4: swap / upside / prints, not the figure', ['swap', 'upside', 'prints'].every((x) => nightConfig(4).types.includes(x)) && !nightConfig(4).types.includes('intruder'));
  check('night 5: the figure too', NEW_TYPES.every((x) => nightConfig(5).types.includes(x)));
  check('nights 4 / 5: at least two of the new kinds', nightConfig(4).newKinds.count === 2 && nightConfig(5).newKinds.count === 2 && nightConfig(5).newKinds.types.includes('intruder'));
  for (const n of [4, 5]) {
    for (let seed = 1; seed <= 20; seed++) {
      const night = makeNight(seed * 7 + n, nightConfig(n));
      const view = createRng(seed + 90);
      let count = 0;
      while (night.state === 'playing' && !night.unknown) {
        for (const ev of night.update(0.25, view.pick(roomList))) {
          if (ev.type !== 'spawn') continue;
          const type = anomalies.find((a) => a.id === ev.id).effect.type;
          if (NEW_TYPES.includes(type)) {
            count++;
            seen[n].add(type);
          }
        }
        fixAll(night);
        if (night.threat) night.report('corridor', SHADOW);
      }
      if (count < 2) short.push(`night ${n} seed ${seed}: ${count}`);
    }
  }
  check('night 4: swap, upside and prints do appear, the figure never (20 seeds)', [...seen[4]].sort().join() === 'prints,swap,upside', [...seen[4]].join());
  check('night 5: the figure appears too (20 seeds)', seen[5].has('intruder'), [...seen[5]].join());
  check('nights 4 / 5: two or more of the new kinds every night (20 seeds each)', short.length === 0, short.slice(0, 5).join(' | '));
  // a kind not shown tonight comes first, then one never shown
  const eng = new AnomalyEngine({ rooms, anomalies, config: { ...nightConfig(5), scripted: [], newTheory: 0, spawnMin: 1, spawnMax: 1, maxActive: 99 }, seed: 5 });
  const firsts = [];
  for (let t = 0.25; t < 30 && firsts.length < 2; t += 0.25) for (const ev of eng.update(t, 'corridor')) if (ev.type === 'spawn') firsts.push(anomalies.find((a) => a.id === ev.id).effect.type);
  check('the first two of the new kinds are of two different kinds', firsts.length === 2 && firsts.every((x) => NEW_TYPES.includes(x)) && firsts[0] !== firsts[1], firsts.join());
}
{
  // what it was, both languages, as in the memo; the kind words for "Missed"
  const lines = {
    swap: ['Two exhibits had changed places.', '2つの展示が入れかわっていました'],
    upside: ['It was hanging upside down.', 'さかさまに吊られていました'],
    prints: ['There were footprints on the floor.', '床に足あとが残っていました'],
    intruder: ['Someone was standing there.', 'だれかが立っていました'],
  };
  check('explain lines of the new kinds as in the memo', Object.entries(lines).every(([k, [e, j]]) => dict.en[`explain.${k}`] === e && dict.ja[`explain.${k}`] === j));
  check('kind words of the new kinds in both languages', NEW_TYPES.every((k) => `type.${k}` in dict.en && `type.${k}` in dict.ja));
  // the security log of night 4: four lines before the first, the end as it was
  const add = {
    en: ['check the plaque matches what stands over it', 'with the hanging ones check which way is up', 'look at the floor too', 'if someone is standing in a room report that too. it may be me. report it anyway', 'i cant sleep in the day anymore'],
    ja: ['札と、その上に立っているやつが合っているか見ろ', '吊ってあるやつは、どっちが上かも見ろ', '床も見ろ', '部屋にだれか立っていたら、それも報告しろ。おれかもしれない。それでも報告しろ', '昼も眠れなくなった'],
  };
  for (const lang of ['en', 'ja']) {
    const ls = logFor(4)[lang].split('\n');
    check(`log 4 (${lang}): the four new lines first, then the page as it was`, ls.slice(0, 5).join('|') === add[lang].join('|') && ls[ls.length - 1] === { en: 'will i', ja: 'おれも、古くなるんだろうか' }[lang] && ls.length === 10, ls.slice(0, 5).join('|'));
  }
  check('log 5 still blank', logFor(5).blank === true && logFor(5).en === '');
}

// ---------- ending closure: the ending's name, the duty record, the true ending ----------
section('ending closure');
{
  const n5 = nightConfig(5);
  // night 5 to dawn, the finale answered with `choice` (or left to 6:00 when null)
  const playFinale = (choice, seed = 4) => {
    const night = makeNight(seed, n5);
    while (night.state === 'playing') {
      night.update(0.25, 'jurassic');
      for (const d of night.active.filter((a) => a.room !== 'jurassic')) night.report(d.room, d.exhibit);
      if (night.threat) night.report('corridor', SHADOW);
      if (choice && night.unknown) night.choose(choice);
    }
    return night;
  };
  const fullTotals = { found: 1, missed: 2, falseReports: 3, retries: 4, archiveUses: 5 };
  const arch = (n) => ({ n, total: cards.length });
  // every card (17): counted from data/archive.js, not a fixed number
  const ALL = cards.length;
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const [choice, no] of [['restore', 1], ['keep', 2], [null, 2]]) {
      const night = playFinale(choice);
      const parts = endingParts(night.choice, { totals: fullTotals, archive: arch(3), lastLog });
      const name = parts.find((p) => p.id === 'name');
      const label = choice || 'no choice';
      check(`${lang} ${label}: ENDING ${no} / 2`, night.state === 'cleared' && !!name && name.html.includes(`ENDING ${no} / 2`) && endingNo(night.choice) === `ENDING ${no} / 2`, name && name.html);
      check(`${lang} ${label}: the ending's name`, name.html.includes(dict[lang][`ending.mark.${no === 1 ? 'restore' : 'keep'}`]));
      check(`${lang} ${label}: line -> shared line -> name -> duty record -> credits`, parts.map((p) => p.id).join() === 'line,common,name,duty,credits', parts.map((p) => p.id).join());
      const escq = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const [s1, s2] = dict[lang][no === 1 ? 'ending.restore' : 'ending.keep'].split('\n');
      check(`${lang} ${label}: the ending line in two sentences, the second one later`, parts[0].html.includes(`<p>${escq(s1)}</p><p class="end-later">${escq(s2)}</p>`) && parts[0].later === true && parts[1].html.includes(escq(dict[lang]['ending.common'])), parts[0].html);
    }
  }
  check('ending names as in the memo', dict.ja['ending.mark.restore'] === 'いまの学説' && dict.en['ending.mark.restore'] === 'As Currently Understood' && dict.ja['ending.mark.keep'] === 'まだ名前のない姿' && dict.en['ending.mark.keep'] === 'Not Yet Named');
  check('TRUE ENDING / Night Shift', dict.en['ending.true'] === 'TRUE ENDING' && dict.ja['ending.true'] === 'TRUE ENDING' && dict.en['ending.true.name'] === 'Night Shift' && dict.ja['ending.true.name'] === '夜勤');

  // the duty record follows what was played: one night as a headless run
  // spec: { fix: plain anomalies fixed, wrong: wrong reports, photo: uses of the daytime record, miss: plain anomalies left to fade, fail }
  const playDuty = (spec) => {
    const night = makeNight(31, quiet, 200);
    if (spec.fail) {
      night.force('trex-upright');
      run(night, AT.failed + 1, 'triassic');
      return night;
    }
    for (let i = 0; i < (spec.photo || 0); i++) {
      night.startArchive('jurassic');
      run(night, n1.photoSeconds + 0.1, 'jurassic');
    }
    const fixes = ['coelo-flip', 'raptor-dup', 'ptera-vanish'].slice(0, spec.fix);
    for (const id of fixes) {
      const def = anomalies.find((a) => a.id === id);
      night.force(id);
      night.report(def.room, def.exhibit);
    }
    for (let i = 0; i < spec.wrong; i++) {
      night.report('triassic', 'eoraptor');
      run(night, n1.falseReportLock + 0.5, 'corridor');
    }
    for (const id of ['skull-flip', 'iguanodon-flip'].slice(0, spec.miss)) night.force(id);
    run(night, 200, 'corridor');
    return night;
  };
  const saved = normalize(null);
  const plan = [
    // night, attempts in order
    [1, [{ fix: 2, wrong: 0, photo: 3, miss: 0 }]],
    [2, [{ fail: true }, { fail: true }, { fix: 1, wrong: 1, photo: 0, miss: 1 }]],
    [3, [{ fix: 3, wrong: 2, photo: 3, miss: 2 }, { fail: true }, { fix: 1, wrong: 0, photo: 1, miss: 0 }]], // played again later: the last clear counts
    [4, [{ fix: 0, wrong: 0, photo: 0, miss: 1 }]],
    [5, [{ fail: true }, { fix: 2, wrong: 1, photo: 3, miss: 0 }]],
  ];
  const want = { found: 0, missed: 0, falseReports: 0, retries: 0, archiveUses: 0 };
  let states = [];
  for (const [no, attempts] of plan) {
    let last = null;
    for (const spec of attempts) {
      const night = playDuty(spec);
      states.push(`${no}:${night.state}`);
      if (night.state === 'cleared') {
        recordClear(saved, no, night.duty);
        last = spec;
      } else {
        recordFail(saved, no);
        want.retries++;
      }
    }
    want.found += last.fix;
    want.missed += last.miss;
    want.falseReports += last.wrong;
    want.archiveUses += last.photo;
  }
  const wantStates = plan.flatMap(([no, a]) => a.map((s) => `${no}:${s.fail ? 'failed' : 'cleared'}`)).join();
  check('duty runs: cleared / lost as planned', states.join() === wantStates, states.join());
  check('daytime record uses are counted by the night (at most 3)', playDuty({ fix: 0, wrong: 0, photo: 2, miss: 0 }).duty.archiveUses === 2 && playDuty({ fix: 0, wrong: 0, photo: 5, miss: 0 }).duty.archiveUses === 3);
  check('five nights: at most 15 uses', want.archiveUses === 7 && LAST_NIGHT * n1.photoUses === 15);
  const got = dutyTotals(saved, LAST_NIGHT);
  check('duty record totals match the play (last clear counts, retries added up)', JSON.stringify(got) === JSON.stringify(want), `${JSON.stringify(got)} vs ${JSON.stringify(want)}`);
  check('night 3: the numbers of the last clear', saved.nightStats[3].found === 1 && saved.nightStats[3].falseReports === 0 && saved.nightStats[3].fails === 1, JSON.stringify(saved.nightStats[3]));
  check('the save survives JSON', JSON.stringify(dutyTotals(normalize(JSON.parse(JSON.stringify(saved))), LAST_NIGHT)) === JSON.stringify(want));
  setLang('en');
  const sheet = dutyHtml(got, arch(ALL));
  check('duty sheet shows each number', [`<dd>${want.found}</dd>`, `<dd>${want.missed}</dd>`, `<dd>${want.falseReports}</dd>`, `<dd>${want.retries}</dd>`, `<dd>${want.archiveUses}</dd>`, `<dd>${ALL} / ${ALL}</dd>`].every((s) => sheet.includes(s)), sheet);
  check('duty sheet: "Archive photos used" / 昼の記録を使った回数', sheet.includes('<dt>Archive photos used</dt><dd>7</dd>') && dict.ja['duty.archiveUses'] === '昼の記録を使った回数' && !('duty.archiveTime' in dict.en) && !('duty.archiveTime' in dict.ja));
  check('duty sheet: no plaque row without foundPlaque', !sheet.includes('Prep Lab') && (sheet.match(/class="duty-row"/g) || []).length === 6);
  {
    const withPlaque = dutyHtml(got, arch(ALL), { foundPlaque: true });
    check('duty sheet: one more row with foundPlaque (en)', (withPlaque.match(/class="duty-row"/g) || []).length === 7 && withPlaque.includes('<dt>The plaque in the Prep Lab</dt><dd>read</dd>'), withPlaque);
    const viaParts = (fp) => endingParts('keep', { totals: got, archive: arch(3), lastLog, foundPlaque: fp }).find((p) => p.id === 'duty').html;
    check('ending: the plaque row only with foundPlaque', viaParts(true).includes('Prep Lab') && !viaParts(false).includes('Prep Lab') && !endingParts('keep', { totals: got, archive: arch(3), lastLog }).find((p) => p.id === 'duty').html.includes('Prep Lab'));
    setLang('ja');
    check('duty sheet: 標本準備室の札：読んだ (ja)', dutyHtml(got, arch(ALL), { foundPlaque: true }).includes('<dt>標本準備室の札</dt><dd>読んだ</dd>'));
    setLang('en');
  }
  check('duty sheet: no ranks', !/\b[SABC] rank|rank|評価/i.test(sheet + dict.en['duty.title'] + dict.ja['duty.title']));
  check('main.js keeps the duty record', /recordClear\(saved, n\.number, n\.duty\)/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')) && /recordFail\(saved, n\.number\)/.test(readFileSync(join(ROOT, 'src/main.js'), 'utf8')));

  // saves of the earlier version: no numbers -> "—", never an error
  for (const old of [{ clearedNight: 5, cards: ['trex-upright'], endings: ['keep'] }, { nightStats: [] }, { nightStats: 'x' }, { nightStats: { 1: { fails: 2 }, 2: null } }, null]) {
    let ok = true;
    let html = '';
    try {
      const s = normalize(old);
      const tot = dutyTotals(s, LAST_NIGHT);
      html = endingParts('keep', { totals: tot, archive: arch(1), lastLog }).find((p) => p.id === 'duty').html;
      ok = Object.values(tot).every((v) => v === null) && (html.match(/<dd>—<\/dd>/g) || []).length === 5 && html.includes(`<dd>1 / ${ALL}</dd>`);
    } catch (e) {
      ok = false;
      html = e.message;
    }
    check(`old save ${JSON.stringify(old)}: duty record with "—"`, ok, html);
  }
  {
    // a save of the version that kept seconds of the photo: the other numbers stay, only the photo row is "—"
    const oldStats = {};
    for (let n = 1; n <= LAST_NIGHT; n++) oldStats[n] = { found: 2, missed: 1, falseReports: 0, archiveSeconds: 12.5, fails: n === 2 ? 1 : 0 };
    const tot = dutyTotals(normalize({ nightStats: oldStats }), LAST_NIGHT);
    setLang('en');
    const html = dutyHtml(tot, arch(4));
    check('save with seconds only: photo uses "—", the rest counted', tot.archiveUses === null && tot.found === 10 && tot.retries === 1 && html.includes('<dt>Archive photos used</dt><dd>—</dd>') && html.includes('<dd>10</dd>'), JSON.stringify(tot));
    const mixed = normalize({ nightStats: JSON.parse(JSON.stringify(oldStats)) });
    recordClear(mixed, 3, { found: 1, missed: 0, falseReports: 0, archiveUses: 2 });
    check('one night cleared again: its seconds replaced by uses, total still "—" while others have seconds', mixed.nightStats[3].archiveUses === 2 && !('archiveSeconds' in mixed.nightStats[3]) && dutyTotals(mixed, LAST_NIGHT).archiveUses === null);
  }
  check('one night without numbers -> "—" (no partial sums)', dutyTotals({ nightStats: { ...saved.nightStats, 4: { fails: 1 } } }, LAST_NIGHT).found === null);

  // all cards (17 / 17): R's last entry and TRUE ENDING; 16 / 17, 15 / 17 (the fifteen of before) or the old 10:
  // the drawer line instead
  check('the archive is 17 cards: true ending at 17 / 17', arch(0).total === 17 && ALL === 17);
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    const full = endingParts('keep', { totals: want, archive: arch(ALL), lastLog });
    check(`${lang} ${ALL}/${ALL}: ... duty -> one more page -> R's last entry -> TRUE ENDING -> credits`, full.map((p) => p.id).join() === 'line,common,name,duty,onemore,lastLog,true,credits', full.map((p) => p.id).join());
    check(`${lang} ${ALL}/${ALL}: no drawer line`, !full.find((p) => p.id === 'duty').html.includes('duty-drawer'));
    check(`${lang} ${ALL}/${ALL}: lines`, full.find((p) => p.id === 'onemore').html.includes(dict[lang]['ending.onemore']) && full.find((p) => p.id === 'true').html.includes('TRUE ENDING') && full.find((p) => p.id === 'true').html.includes(dict[lang]['ending.true.name']));
    check(`${lang} ${ALL}/${ALL} with the other ending too`, endingParts('restore', { totals: want, archive: arch(ALL), lastLog }).some((p) => p.id === 'lastLog'));
    for (const n of [ALL - 1, 15, 10]) {
      const short = endingParts('restore', { totals: want, archive: arch(n), lastLog });
      check(`${lang} ${n}/${ALL}: no last entry`, short.map((p) => p.id).join() === 'line,common,name,duty,credits');
      const drawer = { en: `There is something at the back of the drawer you have not read yet. (Archive ${n} / ${ALL})`, ja: `引き出しの奥に、まだ読んでいない記録がある。（アーカイブ ${n} / ${ALL}）` }[lang];
      check(`${lang} ${n}/${ALL}: the drawer line`, short.find((p) => p.id === 'duty').html.includes(`<p class="duty-drawer">${drawer}</p>`), short.find((p) => p.id === 'duty').html);
    }
  }
  {
    // a save that opened the fifteen cards of before: 15 / 17, no true ending until the two new ones are opened too
    const fifteen = cards.slice(0, 15).map((c) => c.id);
    const s15 = normalize({ cards: fifteen, endings: ['keep'] });
    const n = cards.filter((c) => s15.cards.includes(c.id)).length;
    check('save with the fifteen of before: archive 15 / 17', n === 15 && dict.ja['archive.count'].replace('{total}', cards.length).replace('{n}', n) === '17枚中 15 枚');
    check('save with the fifteen of before: no true ending yet', !endingParts('keep', { totals: want, archive: { n, total: cards.length }, lastLog }).some((p) => p.id === 'lastLog'));
    check('title: アーカイブ（15/17）', dict.ja['title.archive'].replace('{n}', n).replace('{total}', cards.length) === 'アーカイブ（15/17）');
  }
  {
    // a save that saw the true ending with the ten cards of before: the marks stay, the archive reads 10 / 17
    const tenIds = ['trex-upright', 'iguanodon-horn', 'raptor-scaly', 'bronto-label', 'elasmo-head', 'diplo-sprawl', 'brachio-swamp', 'stego-flat', 'spino-upright', 'ovi-label'];
    const old = normalize(JSON.parse(JSON.stringify({ cards: tenIds, endings: ['restore'], trueEnding: true })));
    setLang('ja');
    check('old 10/10 save: TRUE ENDING mark kept', old.trueEnding === true && endingMarksHtml(old.endings, old.trueEnding).includes('TRUE ENDING'));
    check('old 10/10 save: R の最後の記録 still in the archive (security log)', /R の最後の記録<\/span><\/button>$/.test(logListHtml(logEntries(logs, lastLog, { readable: (k) => logReadable(old, k), trueEnding: old.trueEnding }))));
    const n = cards.filter((c) => old.cards.includes(c.id)).length;
    check('old 10/10 save: archive 10 / 17', n === 10 && dict.ja['archive.count'].replace('{total}', cards.length).replace('{n}', n) === '17枚中 10 枚');
    check('old 10/10 save: night 5 again -> no true ending at 10 / 17', !endingParts('keep', { totals: want, archive: { n, total: cards.length }, lastLog }).some((p) => p.id === 'lastLog'));
  }
  check('one more page (memo)', dict.ja['ending.onemore'] === '引き出しの奥に、もう1枚あった。' && dict.en['ending.onemore'] === 'There was one more page at the back of the drawer.');

  // the last entry, word for word
  const memoEn = [
    'This is my last entry.',
    'I stopped reporting all of them a while ago. Every night I leave one of them the old way. I pick the one that looks most worn out from standing the way we now say is right.',
    'As far as I can tell, all they want is to be back in the halls, standing where people used to look up at them and believe in them. The office just happens to be on the way.',
    "We built them wrong, and later we were ashamed of that and put them in the basement. But at the time they were the best we knew how to do, and I don't think that counts as lying.",
    'I wrote the plaque myself. It says Night Guard, 20th-century restoration. Please put me in the prep lab, because it is quiet in there.',
    'To whoever is reading this: what you know will go out of date as well. Stand up straight for as long as you can.',
    'R.',
  ];
  const memoJa = [
    'これが最後の記録だ。',
    'ぜんぶ報告するのは、だいぶ前にやめた。毎晩ひとつだけ、古い姿のままにしておく。正しい姿で立たされているのが、いちばんつらそうに見えるやつを。',
    'あいつらが行きたいのは警備室じゃない。展示室だ。みんなに見上げられて、本物だと信じてもらえていた、あの場所にもう一度立ちたいだけだ。',
    'あいつらをまちがった姿で作ったのは、おれたちだ。あとで恥ずかしくなって、地下に押しこんだ。でも、あのときはあれが精いっぱいだった。うそをついたわけじゃない。',
    '札は自分で書いた。「夜間警備員　20世紀の復元」。置き場所は標本準備室にしてほしい。あそこは静かだから。',
    'これを読んでいるあんたへ。あんたの知っていることも、いつか古くなる。立っていられるうちは、まっすぐ立っていてくれ。',
    'R',
  ];
  check('last entry (en) word for word', lastLog.en.split('\n\n').join('|') === memoEn.join('|'), lastLog.en);
  check('last entry (ja) word for word', lastLog.ja.split('\n\n').join('|') === memoJa.join('|'), lastLog.ja);
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    const html = lastLogHtml(lastLog);
    const shown = html.match(/<div class="log-text">([\s\S]*)<\/div><\/div>$/);
    const text = shown && shown[1].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    check(`last entry on screen (${lang}) is the memo text`, text === (lang === 'en' ? memoEn : memoJa).join('\n\n'));
  }
  check('the guard plaque matches the entry', lastLog.ja.includes('夜間警備員') && nightConfig(5).fixtures[0].exhibit.nameKey && dict.ja[nightConfig(5).fixtures[0].exhibit.nameKey].startsWith('夜間警備員'));

  // playing it: the last entry is remembered once shown, then the archive and the title have it
  const playThrough = (archive) => {
    const box = { className: '', innerHTML: '', style: { setProperty() {} }, classList: { add() {}, remove() {} }, offsetWidth: 0 };
    const el = { innerHTML: '', querySelector: () => box, addEventListener() {}, removeEventListener() {} };
    const s = normalize({ cards: cards.slice(0, archive.n).map((c) => c.id), endings: ['keep'] });
    let done = 0;
    let seenAt = null;
    const shown = [];
    const r = renderEnding(el, 'keep', () => done++, {
      totals: dutyTotals(s, LAST_NIGHT),
      archive,
      lastLog,
      onTrueEnding: () => {
        s.trueEnding = true;
        seenAt = shown.length;
      },
    });
    shown.push(box.innerHTML);
    let presses = 0;
    for (let i = 0; i < 20 && !done; i++) {
      r.next();
      presses++;
      // a press on the ending line before its second sentence only shows that sentence (same part)
      if (!done && box.innerHTML !== shown[shown.length - 1]) shown.push(box.innerHTML);
    }
    r.cancel();
    return { s, done, seenAt, shown, presses };
  };
  setLang('ja');
  const p10 = playThrough(arch(ALL));
  check(`${ALL}/${ALL} played through: ends once`, p10.done === 1 && p10.shown.length === 8, String(p10.shown.length));
  check(`${ALL}/${ALL}: the first press shows the second sentence, then on part by part`, p10.presses === 9, String(p10.presses));
  check(`${ALL}/${ALL}: remembered when the last entry shows`, p10.s.trueEnding === true && p10.seenAt === 5 &&p10.shown[5].includes('これが最後の記録だ。'), String(p10.seenAt));
  check('after it: R の最後の記録 at the end of the security log', /R の最後の記録<\/span><\/button>$/.test(logListHtml(logEntries(logs, lastLog, { readable: (k) => logReadable(p10.s, k), trueEnding: p10.s.trueEnding }))));
  check('after it: TRUE ENDING on the title', endingMarksHtml(p10.s.endings, p10.s.trueEnding).includes('TRUE ENDING'));
  const p9 = playThrough(arch(10));
  check(`10/${ALL} played through: nothing remembered`, p9.done === 1 && p9.s.trueEnding === false && p9.seenAt === null && p9.shown.length === 5);
  const p16 = playThrough(arch(ALL - 1));
  check(`${ALL - 1}/${ALL} played through: no true ending (one card short)`, p16.done === 1 && p16.s.trueEnding === false && p16.seenAt === null && p16.shown.length === 5);
  check('before it: no last entry in the archive', !archiveListHtml(cards, p9.s.cards).includes('R の最後の記録') && !logListHtml(logEntries(logs, lastLog, { readable: (k) => logReadable(p9.s, k), trueEnding: p9.s.trueEnding })).includes('R の最後の記録'));
  check('before it: no TRUE ENDING on the title', !endingMarksHtml(['keep'], false).includes('TRUE ENDING'));
  const marks = endingMarksHtml(['keep'], false);
  check('title marks: the seen ending by name, the other as ？？？', marks.includes('まだ名前のない姿') && marks.includes('？？？') && !marks.includes('現在の学説'), marks);
  check('title marks: nothing before any ending', endingMarksHtml([], false) === '');
  setLang('en');
  check('title marks (en)', endingMarksHtml(['restore', 'keep'], true).includes('As Currently Understood') && endingMarksHtml(['restore'], false).includes('???'));
  {
    // the ending marks keep their classes (20261118-museum-26: the footprints' class no longer clashes with them)
    const classes = (h) => (h.match(/class="[^"]*"/g) || []).join(' ');
    check('title marks: classes as before', classes(endingMarksHtml(['restore', 'keep'], true)) === 'class="progress endings" class="mark mark-restore" class="mark mark-keep" class="mark mark-true"' && classes(endingMarksHtml(['keep'], false)).includes('class="mark mark-unseen"'), classes(endingMarksHtml(['restore', 'keep'], true)));
  }
  const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  check('main.js: archive and title get the true ending', /logEntries\(logs, lastLog, \{ readable: \(n\) => storage\.logReadable\(saved, n\), trueEnding: saved\.trueEnding === true \}\)/.test(mainSrc) && /trueEnding: !!saved\.trueEnding/.test(mainSrc));
  check('main.js: ?ending does not save', /function showDebugEnding[\s\S]*?\n}/.exec(mainSrc) && !/persist|onTrueEnding|saved\./.test(/function showDebugEnding[\s\S]*?\n}/.exec(mainSrc)[0]));
  const ep = (q) => parseParams(q).ending;
  check('?ending=1 / 2 / true', ep('?ending=1') === 'restore' && ep('?ending=2') === 'keep' && ep('?ending=true') === 'true' && ep('?ending=3') === null && ep('?ending=toString') === null && ep('') === null);
}

// ---------- view state / params ----------
section('view / params');
{
  const cre = rooms.find((r) => r.id === 'cretaceous');
  const defs = ['trex-upright', 'raptor-dup', 'iguanodon-flip', 'ovi-label'].map((id) => anomalies.find((a) => a.id === id));
  const v = viewState(cre, defs);
  const by = (id) => v.items.filter((i) => i.ex.id === id);
  check('old look applied', by('trex')[0].old === true);
  check('duplicate adds a copy', by('velociraptor').length === 2);
  check('flip applied', by('iguanodon')[0].flip === true);
  check('label swapped', by('oviraptor')[0].labelKey === 'label.eggThief');
  check('no anomaly -> normal', by('spinosaurus')[0].old === false && by('spinosaurus')[0].labelKey === 'ex.spinosaurus');
  check('dark room', viewState(cre, [anomalies.find((a) => a.id === 'cretaceous-dark')]).dark === true);
}
{
  const p = parseParams('?night=2&fast=10&seed=42&anomaly=trex-upright&lang=ja&reset');
  check('params parsed', p.night === 2 && p.fast === 10 && p.seed === 42 && p.anomaly === 'trex-upright' && p.lang === 'ja' && p.reset === true, JSON.stringify(p));
  const d = parseParams('');
  check('params defaults', d.night === null && d.fast === 1 && d.seed === null && d.anomaly === null && d.lang === null && d.reset === false, JSON.stringify(d));
  check('bad params ignored', parseParams('?fast=abc&lang=fr&night=0').fast === 1 && parseParams('?lang=fr').lang === null);
}

// ---------- touch layout (phones held sideways) ----------
section('touch layout');
// A short fingerprint of a long text (FNV-1a, 32 bit)
const fingerprint = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
};
// Every rail (and wall plaque) the PC layout draws: all rooms x en / ja x normal, each anomaly, all duplicates, absent, night 5
const pcRailText = () => {
  const langWas = getLang();
  const guard = nightConfig(LAST_NIGHT).fixtures.map((f) => ({ room: f.room, ex: f.exhibit }));
  let s = '';
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const room of rooms.filter((r) => !r.corridor)) {
      // the kinds of memo 22 (swap, upside, footprints, figure) came later: not part of the print
      // nor the two theories of memo 23 (ovi-old, skull-bison). The skull that left its cart is drawn as before memo 23
      // (with a pedestal; since then it takes the cart with it, see 'skull-bison: off its cart').
      const later = ['ovi-old', 'skull-bison'];
      const mine = anomalies.filter((a) => a.room === room.id && a.exhibit && !NEW_TYPES.includes(a.effect.type) && !later.includes(a.id));
      const states = [[], ...mine.map((a) => [a]), mine.filter((a) => a.effect.type === 'duplicate')];
      const extra = guard.filter((g) => g.room === room.id).map((g) => g.ex);
      for (const defs of states) for (const ex of [[], extra]) s += sceneHtml(viewState(room, defs, [], ex).items);
      // nor the empty plinth picture of memo 27 (drawn with the plain stand, as before; the rail is the same)
      const asBefore = { ...room, exhibits: room.exhibits.map(({ cart, plinth, ...e }) => e) };
      for (const e of room.exhibits) s += sceneHtml(viewState(asBefore, [], [e.id]).items);
    }
  }
  setLang(langWas);
  // the cut wires of a hung model that came down (added later) are not part of the rail: left out of the print
  return s.split('<div class="cut-wires"><i></i><i></i></div>').join('');
};
// Taken before the touch layout was added ('ad28c8e9'), retaken once in 20261118-museum-23: the Prep Lab rail keeps
// room for the skull's new plaque text (Bison alticornis / バイソン・アルティコルニス, wider than its name), so its
// slot is wider. With that text cut to one letter the print is 'ad28c8e9' again: nothing else changed.
const PC_RAIL_PRINT = 'ce49cab1';
const PC_SIDE_PRINT = '1130b60b'; // the side panel markup of Monitor.build(), moved as it was into sideHtml()
check('PC (no touch): plaque rail and wall plaque exactly as before', fingerprint(pcRailText()) === PC_RAIL_PRINT, fingerprint(pcRailText()));
{
  // when the touch layout is on
  check(`touch: finger and short side under ${TOUCH_SHORT_SIDE}`, TOUCH_SHORT_SIDE === 600 && touchMode(null, { coarse: true, width: 844, height: 390 }) === true && touchMode(null, { coarse: true, width: 390, height: 844 }) === true && touchMode(null, { coarse: true, width: 800, height: 360 }) === true);
  check('touch: not with a mouse, not on a tablet (short side 600+)', touchMode(null, { coarse: false, width: 844, height: 390 }) === false && touchMode(null, { coarse: true, width: 1024, height: 768 }) === false && touchMode(null, { coarse: true, width: 960, height: 600 }) === false && touchMode(null, { coarse: true, width: 1000, height: 599 }) === true);
  check('touch: ?touch=1 forces it on, ?touch=0 off', touchMode(true, { coarse: false, width: 1920, height: 1080 }) === true && touchMode(false, { coarse: true, width: 844, height: 390 }) === false);
  check('?touch=1 / 0 / other', parseParams('?touch=1').touch === true && parseParams('?touch=0').touch === false && parseParams('?touch=yes').touch === null && parseParams('').touch === null);
  check('upright only blocks in the touch layout', portraitBlocked(true, { width: 390, height: 844 }) === true && portraitBlocked(true, { width: 844, height: 390 }) === false && portraitBlocked(false, { width: 390, height: 844 }) === false);
}
{
  // the touch rail: every room x en / ja x the states of the PC rail checks, plus night 5
  const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const crosses = (s, b) => {
    for (let k = 0; k <= 200; k++) {
      const x = s.x1 + ((s.x2 - s.x1) * k) / 200;
      const y = s.y1 + ((s.y2 - s.y1) * k) / 200;
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true;
    }
    return false;
  };
  const label = (p) => `${p.it.ex.id}${p.it.copy ? ' copy' : ''}`;
  const guard = nightConfig(LAST_NIGHT).fixtures.map((f) => ({ room: f.room, ex: f.exhibit }));
  const langWas = getLang();
  setTouchLayout(true);
  const R = railMetrics();
  const top = railTop();
  const gap = R.gap * FEED.w;
  const bad = { body: [], apart: [], frame: [], order: [], count: [], wall: [], above: [], dupNext: [], small: [], wallSmall: [], still: [] };
  let walls = 0;
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const room of rooms.filter((r) => !r.corridor)) {
      const mine = anomalies.filter((a) => a.room === room.id && a.exhibit);
      const dups = mine.filter((a) => a.effect.type === 'duplicate');
      const labels = mine.filter((a) => a.effect.type === 'label');
      const longest = Object.values(
        labels.reduce((acc, a) => {
          const cur = acc[a.exhibit];
          if (!cur || String(dict[lang][a.effect.labelKey]).length > String(dict[lang][cur.effect.labelKey]).length) acc[a.exhibit] = a;
          return acc;
        }, {}),
      );
      const states = [
        { name: 'normal', defs: [] },
        ...mine.map((a) => ({ name: a.id, defs: [a] })),
        { name: 'all duplicates + longest plaques', defs: [...dups, ...longest.filter((l) => !dups.some((d) => d.exhibit === l.exhibit))] },
        ...room.exhibits.map((e) => ({ name: `${e.id} absent`, defs: [], absent: [e.id] })),
      ];
      const extra = guard.filter((g) => g.room === room.id).map((g) => g.ex);
      const normalAt = {};
      for (const withGuard of extra.length ? [false, true] : [false]) {
        for (const st of states) {
          const tag = `${lang} ${room.id} ${st.name}${withGuard ? ' (night 5)' : ''}`;
          const items = viewState(room, st.defs, st.absent || [], withGuard ? extra : []).items;
          const lays = items.map((it) => ({ it, l: exhibitLayout(it) }));
          const rail = railLayout(items);
          if (rail.length !== items.filter((it) => it.ex.kind !== 'plaque').length) bad.count.push(tag);
          for (const p of rail) {
            for (const { it, l } of lays) if (meets(p, l.body)) bad.body.push(`${tag}: plaque of ${label(p)} on ${it.ex.id}`);
            if (p.x0 < 0 || p.x1 > FEED.w || p.y0 < top - 1e-6 || p.y1 > FEED.h + 1e-6) bad.frame.push(`${tag}: ${label(p)}`);
            if (p.y1 - p.y0 < R.plaqueH - 1e-6) bad.small.push(`${tag}: ${label(p)}`);
          }
          const byX = [...rail].sort((a, b) => a.x0 - b.x0);
          for (let i = 1; i < byX.length; i++) if (byX[i].x0 < byX[i - 1].x1 + gap - 1e-6) bad.apart.push(`${tag}: ${label(byX[i - 1])} / ${label(byX[i])}`);
          for (let i = 1; i < byX.length; i++) if (byX[i].anchor.x < byX[i - 1].anchor.x - 1e-6) bad.order.push(`${tag}: ${label(byX[i - 1])} before ${label(byX[i])}`);
          for (const { it, l } of lays) if (it.ex.kind !== 'plaque' && l.body.y1 > top + 1e-6) bad.above.push(`${tag}: ${it.ex.id}`);
          for (const { it, l } of lays.filter((x) => x.it.ex.kind === 'plaque')) {
            walls++;
            if (l.plaque.y1 - l.plaque.y0 < TOUCH.wall.minH - 1e-6) bad.wallSmall.push(tag);
            if (l.plaque.x0 < 0 || l.plaque.x1 > FEED.w || l.plaque.y0 < 0) bad.frame.push(`${tag}: wall plaque`);
            for (const o of lays) if (o.it !== it && meets(l.plaque, o.l.body)) bad.wall.push(`${tag}: on ${o.it.ex.id}`);
            for (const p of rail) if (crosses({ x1: (p.x0 + p.x1) / 2, y1: p.y0, x2: p.anchor.x, y2: p.anchor.y }, l.plaque)) bad.wall.push(`${tag}: line of ${label(p)}`);
            for (const p of rail) if (meets(l.plaque, p)) bad.wall.push(`${tag}: on plaque of ${label(p)}`);
          }
          for (const d of st.defs.filter((a) => a.effect.type === 'duplicate')) {
            const ids = byX.map(label);
            if (Math.abs(ids.indexOf(d.exhibit) - ids.indexOf(`${d.exhibit} copy`)) !== 1) bad.dupNext.push(`${tag}: ${ids.join(',')}`);
          }
          const centre = (p) => Math.round(((p.x0 + p.x1) / 2) * 10) / 10;
          if (st.name === 'normal' && !withGuard) for (const p of rail) normalAt[label(p)] = centre(p);
          if (st.defs.length === 1 && st.defs[0].effect.type === 'label') {
            const p = rail.find((q) => q.it.ex.id === st.defs[0].exhibit);
            if (!p || centre(p) !== normalAt[label(p)]) bad.still.push(tag);
          }
        }
      }
    }
  }
  setLang(langWas);
  check('touch rail: no plaque on any exhibit, en + ja, duplicated / rewritten / absent / night 5', bad.body.length === 0, bad.body.slice(0, 6).join(' | '));
  check(`touch rail: plaques at least ${gap}px apart`, bad.apart.length === 0, bad.apart.slice(0, 6).join(' | '));
  check('touch rail: plaques (and the wall plaque) inside the feed', bad.frame.length === 0, bad.frame.slice(0, 6).join(' | '));
  check('touch rail: plaques in the order the exhibits stand', bad.order.length === 0, bad.order.slice(0, 6).join(' | '));
  check('touch rail: one plaque per exhibit and per copy', bad.count.length === 0, bad.count.slice(0, 6).join(' | '));
  check('touch rail: every exhibit ends above the rail', bad.above.length === 0, bad.above.slice(0, 6).join(' | '));
  check('touch rail: a duplicate plaque right next to its original', bad.dupNext.length === 0, bad.dupNext.slice(0, 6).join(' | '));
  check('touch rail: a rewritten plaque stays where it was', bad.still.length === 0, bad.still.slice(0, 6).join(' | '));
  check('touch wall plaque: on no exhibit, plaque or leader line', walls > 0 && bad.wall.length === 0, bad.wall.slice(0, 6).join(' | '));
  check(`touch rail: plaques ${R.plaqueH} px high`, bad.small.length === 0, bad.small.slice(0, 6).join(' | '));
  check(`touch wall plaque: ${TOUCH.wall.minH} px high or more`, bad.wallSmall.length === 0, bad.wallSmall.slice(0, 3).join(' | '));
  // 54 px is all the room under the front row (y 92.5 % = 666 px), the most a plaque can have without covering it
  const lowest = Math.max(...rooms.flatMap((r) => r.exhibits.filter((e) => e.kind !== 'plaque').map((e) => exhibitLayout({ ex: e, dx: 0, dy: 0, labelKey: e.nameKey }).body.y1)));
  check(`touch rail: plaques take all the room under the front row (54 px, ${R.font} px text, more than the 17 px before memo 32)`, R.plaqueH === 54 && Math.abs(FEED.h - lowest - R.plaqueH) < 1e-6 && Math.abs(top - lowest) < 1e-6 && R.font > 17, `${lowest}`);
  check('touch rail: bigger than on PC', R.plaqueH > RAIL.plaqueH && R.font > 12);
  setTouchLayout(false);
  check('touch off again: the PC rail exactly as before', !isTouchLayout() && fingerprint(pcRailText()) === PC_RAIL_PRINT && railMetrics() === RAIL && railTop() === RAIL_TOP);
}
{
  // style.css draws the touch sizes of src/camera.js TOUCH, only under html.touch
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  const rule = (sel) => ((css.match(new RegExp(`(^|\\n)${sel.replace(/[.()*>]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`)) || [])[2] || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const num = (sel, prop) => Number(((rule(sel).match(new RegExp(`(^|[;\\s])${prop}:\\s*(-?[\\d.]+)`)) || [])[2]));
  const R = TOUCH.rail;
  const S = TOUCH.side;
  check('touch CSS: rail plaque height / text / padding as laid out', num('html.touch .rail-plaque', 'height') === R.plaqueH && num('html.touch .rail-plaque', 'font-size') === R.font && /padding:\s*0 10px/.test(rule('html.touch .rail-plaque')) && R.pad === 10 * 2 + 1 * 2);
  check('touch CSS: rail band as laid out', /height:\s*7\.5%/.test(rule('html.touch .rail-band')) && R.h === 0.075);
  check('touch CSS: wall plaque text / height as laid out', num('html.touch .exhibit.wall-plaque .plaque', 'font-size') === TOUCH.wall.font && num('html.touch .exhibit.wall-plaque .plaque', 'min-height') === TOUCH.wall.minH);
  check('touch CSS: side panel parts as laid out', num('html.touch .side', 'gap') === S.gap && /padding:\s*10px/.test(rule('html.touch .side')) && S.pad === 10 && num('html.touch .side .dawn', 'height') === S.dawn && num('html.touch .side .night-label', 'height') === S.night && num('html.touch .side .cam-btn', 'height') === S.camH && num('html.touch .side .cams', 'gap') === S.camGap && /repeat\(2,/.test(rule('html.touch .side .cams')) && S.camCols === 2 && num('html.touch .side .archive-photo-btn', 'height') === S.archiveH && num('html.touch .side .warn-body', 'height') === S.warnH && num('html.touch .side .reported', 'height') === S.reported && num('html.touch .side .pause-btn', 'height') === S.pauseH);
  check('touch CSS: the dawn block adds up (label 14 + clock 46 + 2 + bar 14)', num('html.touch .side .dawn-label', 'line-height') + num('html.touch .side .clock', 'line-height') + num('html.touch .side .dawn-bar', 'margin-top') + num('html.touch .side .dawn-bar', 'height') === S.dawn);
  check('touch CSS: no ◀ ▶ and no side titles', /display:\s*none/.test(rule('html.touch .side .side-title, html.touch .side .cam-step')));
  check('touch CSS: buttons a finger can press', num('html.touch .btn', 'min-height') >= TOUCH.minPress && num('html.touch .btn.small', 'min-height') >= TOUCH.minPress && num('html.touch .archive-item', 'min-height') >= TOUCH.minPress && TOUCH.minPress === 84);
  check('touch CSS: text about 22 px', num('html.touch .btn', 'font-size') >= 22 && num('html.touch .osd', 'font-size') >= 22 && num('html.touch .card-text', 'font-size') >= 22 && num('html.touch .log-text', 'font-size') >= 22 && num('html.touch .rules-list', 'font-size') >= 22);
  // memo 32: text to read on screens that scroll is 26 px (cards, archive, ending); buttons stay 22 px
  check(
    'touch CSS: text to read 26 px (cards, archive, ending, popup), buttons 22 px',
    num('html.touch .card-text', 'font-size') === 26 && num('html.touch .card-name', 'font-size') === 30 && num('html.touch .card-old', 'font-size') === 26 && num('html.touch .card-label', 'font-size') === 18 &&
      num('html.touch .archive-item', 'font-size') === 26 && num('html.touch .archive-tag', 'font-size') === 20 &&
      num('html.touch .archive-detail .log-text', 'font-size') === 26 && num('html.touch .archive-detail .log-page.last-log .log-text', 'font-size') === 26 &&
      num('html.touch .log-page.last-log .log-text', 'font-size') === 26 && num('html.touch .ending-part .duty-drawer', 'font-size') >= 26 && num('html.touch .duty-row', 'font-size') >= 26 &&
      num('html.touch .popup-q', 'font-size') === 26 &&
      num('html.touch .btn', 'font-size') === 22 && num('html.touch .btn.small', 'font-size') === 22,
  );
  // the wall plaque stays 14 px: 15 px and up reach the skeleton in the Prep Lab (the check above)
  check(`touch: rail plaques bigger than before memo 32 (17 -> ${R.font}), the wall plaque not smaller`, R.font > 17 && TOUCH.wall.font >= 14);
  check('touch CSS: long screens scroll in their own frame', /overflow-y:\s*auto/.test(rule('html.touch .title-wrap, html.touch .result-wrap, html.touch .pause-wrap, html.touch .intro-wrap.with-log')) && /touch-action:\s*pan-y/.test(rule('html.touch .howto, html.touch .archive-list, html.touch .archive-detail, html.touch .ending-wrap')));
  // the touch section: every rule under html.touch (the PC layout untouched)
  const sec = css.slice(css.indexOf('/* ---------- touch layout'));
  const sels = [...sec.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim());
  const loose = sels.filter((s) => s.split(',').some((x) => !x.trim().startsWith('html.touch ')));
  check('touch CSS: every rule of the touch section starts with html.touch', sels.length > 40 && loose.length === 0, loose.slice(0, 4).join(' | '));
  // hover looks only with a mouse
  const bare = css.replace(/@media \(hover: hover\) \{[^{}]*\{[^{}]*\} \}/g, '').match(/[^{}]*:hover[^{}]*\{/g) || [];
  check('hover looks only inside @media (hover: hover)', bare.length === 0 && /@media \(hover: hover\) \{ \.btn:hover/.test(css), bare.join(' | '));
  check('no double-tap zoom, no long-press menu, no text selection', /touch-action:\s*manipulation/.test(rule('html, body')) && /-webkit-touch-callout:\s*none/.test(rule('html, body')) && /user-select:\s*none/.test(rule('html, body')));
  check('safe area around the stage (a notch), 100dvh', /env\(safe-area-inset-left/.test(rule('#viewport')) && /env\(safe-area-inset-right/.test(rule('#viewport')) && /100dvh/.test(rule('#viewport')) && /env\(safe-area-inset-left/.test(rule('#stage')));
}
{
  // the side panel in the touch layout: 6 cameras 2 x 3, archive photo and pause, all 84 px+, within 720 px
  const S = TOUCH.side;
  const html = sideHtml(rooms);
  const cams = (html.match(/class="cam-btn"/g) || []).length;
  check('touch side: 6 camera buttons, archive photo, pause in the panel', cams === 6 && html.includes('archive-photo-btn') && html.includes('pause-btn'));
  check('touch side: cameras, archive photo and pause each 84 px high or more', [S.camH, S.archiveH, S.pauseH].every((h) => h >= TOUCH.minPress));
  const total = sideTouchHeight(cams);
  check('touch side: everything fits in 720 px (no scrolling)', total <= S.h && S.h === 720, `${total}px`);
  check('touch side: 3 rows of cameras', Math.ceil(cams / S.camCols) === 3);
  check('PC side panel markup as before', fingerprint(html) === PC_SIDE_PRINT, fingerprint(html));
  check('the monitor builds the side panel from sideHtml', /sideHtml\(this\.rooms\)/.test(readFileSync(join(ROOT, 'src/camera.js'), 'utf8')));
}
{
  // upright: the night stops (as the pause), and stays stopped until resumed
  check('upright on the monitor -> pause', pauseForPortrait({ blocked: true, screen: 'monitor', paused: false }) === true);
  check('upright elsewhere / already paused / sideways -> nothing to do', pauseForPortrait({ blocked: true, screen: 'title', paused: false }) === false && pauseForPortrait({ blocked: true, screen: 'monitor', paused: true }) === false && pauseForPortrait({ blocked: false, screen: 'monitor', paused: false }) === false);
  // the loop of main.js, by hand: check first, then the night runs only when not paused
  const night = makeNight(3, { ...n1, scripted: [], spawnMin: 1e6, spawnMax: 1e6 });
  const g = { screen: 'monitor', paused: false };
  const step = (blocked) => {
    if (pauseForPortrait({ blocked, screen: g.screen, paused: g.paused })) g.paused = true;
    if (!g.paused) night.update(1 / 60, 'triassic');
  };
  for (let i = 0; i < 60; i++) step(false);
  const at = night.remaining;
  for (let i = 0; i < 600; i++) step(true);
  const held = night.remaining;
  for (let i = 0; i < 600; i++) step(false); // sideways again: still paused until "Resume"
  check('upright: the clock does not run (and not after turning back, until Resume)', g.paused && at < NIGHT_SECONDS && held === at && night.remaining === at, `${at} ${held} ${night.remaining}`);
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  check('main.js: the loop pauses when upright, before the night runs', /if \(pauseForPortrait\(\{ blocked: view\.blocked, screen: game\.screen, paused: game\.paused \}\)\) setPaused\(true\);\s*if \(!game\.paused\) \{/.test(main));
  check('main.js: turning upright pauses at once (fit -> updateTouch)', /function updateTouch\(\) \{[\s\S]*?pauseForPortrait\([\s\S]*?setPaused\(true\)/.test(main) && /function fit\(\) \{[\s\S]*?updateTouch\(\);/.test(main));
  check('main.js: "rotate your phone" shown only while upright', /rotateEl\.classList\.toggle\('hidden', !view\.blocked\)/.test(main));
  check('main.js: <html class="touch"> and both layouts switched together', /classList\.toggle\('touch', touch\)/.test(main) && /setTouchLayout\(touch\)/.test(main) && /setTouchText\(touch\)/.test(main));
  check('main.js: fit() in the safe area, again on rotation / visualViewport', /paddingLeft/.test(main) && /visualViewport\.addEventListener\('resize', fit\)/.test(main) && /'orientationchange'/.test(main));
  check('main.js: full screen, then landscape, failures ignored', /requestFullscreen/.test(main) && /lock\('landscape'\)/.test(main) && /\.catch\(\(\) => \{\}\)/.test(main) && (main.match(/tryFullscreen\(\);/g) || []).length === 2);
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  check('index.html: the rotate guide with its icon (SVG, no emoji)', /id="rotate" class="rotate hidden"/.test(html) && /<svg class="rotate-icon"/.test(html) && !/[\u{1F300}-\u{1FAFF}]/u.test(html));
  check('rotate text (en / ja)', dict.en['rotate.text'] === 'Rotate your phone to landscape' && dict.ja['rotate.text'] === 'スマホを横にしてください');
}
{
  // words: tap, not click; no keys in the touch layout
  const langWas = getLang();
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    setTouchText(true);
    const how = howtoHtml();
    check(`touch words: "tap to continue" (${lang})`, t('common.continue') === { en: 'Tap to continue', ja: 'タップで次へ' }[lang] && t('howto.controls') === dict[lang]['howto.controls.touch']);
    check(`touch How to play: no keys, no Sticky Keys note, tap (${lang})`, !/Shift|Space|Esc|←|クリック|click/i.test(how) && /tap|タップ/i.test(how) && !how.includes('rules-note') && how.includes(dict[lang]['howto.rule.1']), how);
    setTouchText(false);
    const pc = howtoHtml();
    check(`PC How to play unchanged (${lang})`, pc.includes(dict[lang]['howto.controls'].split('\n')[0]) && pc.includes('rules-note'));
  }
  setLang(langWas);
  const touchKeys = Object.keys(dict.en).filter((k) => k.endsWith('.touch'));
  check('touch texts in both languages, for keys that exist', touchKeys.length >= 2 && touchKeys.every((k) => k in dict.ja && k.slice(0, -6) in dict.en), touchKeys.join(', '));
  check('touch texts say tap, not click', touchKeys.every((k) => !/click|クリック/i.test(dict.en[k] + dict.ja[k])));
}

// ---------- touch: the title and the pause fit in 720 px (no scrolling) ----------
// Screens rendered into a stand-in element (no DOM): only innerHTML is kept.
const node = () => ({ addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} } });
const stubEl = () => ({ innerHTML: '', querySelector: () => node(), querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} });
const noop = () => {};
// The PC print of the title (PC_SCREENS_PRINT) was taken with 15 cards ("Archive (n/15)"): the title states keep
// that number, so the print checks the markup, not the card count (17 since 20261118-museum-23)
const PRINT_CARDS = 15;
const titleOpts = (o) => ({
  lang: getLang(), sound: null, volume: 1, reduceScare: false, clearedNight: 0, startNight: 1, nights: [1], cards: [], cardTotal: PRINT_CARDS, endings: [], trueEnding: false,
  onPickNight: noop, onArchive: noop, onStart: noop, onLang: noop, onSound: noop, onVolume: noop, onReduceScare: noop, ...o,
});
// every title the game can show: before / after choosing the sound, first night / later nights, endings seen
const TITLE_STATES = [
  { name: 'no sound yet', o: {} },
  { name: 'sound on', o: { sound: 'on' } },
  { name: 'sound off', o: { sound: 'off' } },
  { name: 'sound on, night 3 of 3 open, endings', o: { sound: 'on', volume: 2, reduceScare: true, clearedNight: 2, startNight: 3, nights: [1, 2, 3], cards: cards.slice(0, 7), endings: ['restore'] } },
  { name: 'sound on, all 5 nights, both endings + true', o: { sound: 'on', clearedNight: 5, startNight: 5, nights: [1, 2, 3, 4, 5], cards: cards.slice(0, PRINT_CARDS), endings: ['restore', 'keep'], trueEnding: true } },
  { name: 'no sound yet, night 2 open', o: { clearedNight: 1, startNight: 2, nights: [1, 2] } },
];
const titleHtml = (o) => {
  const el = stubEl();
  renderTitle(el, titleOpts({ lang: getLang(), ...o }));
  return el.innerHTML;
};
const pauseHtml = (reduce, sound) => {
  const el = stubEl();
  renderPause(el, 12345, { onResume: noop, onQuit: noop, onReduceScare: noop, onSound: noop, onVolume: noop }, reduce, sound);
  return el.innerHTML;
};
const PAUSE_STATES = [
  [false, { on: true, volume: 1 }],
  [true, { on: false, volume: 0 }],
  [false, { on: true, volume: 2 }],
];
const pcScreensText = () => {
  const langWas = getLang();
  let s = '';
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const st of TITLE_STATES) s += titleHtml(st.o);
    for (const [r, so] of PAUSE_STATES) s += pauseHtml(r, so);
  }
  setLang(langWas);
  return s;
};
// taken before the touch title / pause were laid out in rows of two ('40c15cdf'); memo 24 renamed the ja ending
// 「現在の学説」 -> 「いまの学説」 (on the title's endings line). With the old name the print is '40c15cdf' again.
const PC_SCREENS_PRINT = '1a75ecf7';
{
  setTouchText(false);
  setTouchLayout(false);
  {
    const now = dict.ja['ending.mark.restore'];
    dict.ja['ending.mark.restore'] = '現在の学説';
    const old = fingerprint(pcScreensText());
    dict.ja['ending.mark.restore'] = now;
    check('PC title / pause: only the ja ending name changed since before', old === '40c15cdf', old);
  }
  check('PC (no touch): title and pause markup exactly as before', fingerprint(pcScreensText()) === PC_SCREENS_PRINT, fingerprint(pcScreensText()));
}
// A tiny tree of the markup: { tag, cls, kids, text }
const parseHtml = (html) => {
  const root = { tag: 'root', cls: '', kids: [], text: '' };
  const stack = [root];
  const ent = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[4] !== undefined) {
      top.kids.push({ tag: '#text', cls: '', kids: [], text: ent(m[4]) });
    } else if (m[1]) stack.pop();
    else {
      const n = { tag: m[2], cls: ((m[3].match(/class="([^"]*)"/) || [])[1] || '').trim(), attrs: m[3], kids: [], text: '' };
      top.kids.push(n);
      if (!/^(img|br|input)$/.test(m[2])) stack.push(n);
    }
  }
  return root;
};
const textOf = (n) => (n.tag === '#text' ? n.text : n.kids.map(textOf).join(''));
const elems = (n) => n.kids.filter((k) => k.tag !== '#text');
const has = (n, c) => n.cls.split(/\s+/).includes(c);
const findAll = (n, pred, out = []) => {
  for (const k of elems(n)) {
    if (pred(k)) out.push(k);
    findAll(k, pred, out);
  }
  return out;
};
const css15 = readFileSync(join(ROOT, 'style.css'), 'utf8');
const rule15 = (sel) => ((css15.match(new RegExp(`(^|\\n)${sel.replace(/[.()*>]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`)) || [])[2] || '').replace(/\/\*[\s\S]*?\*\//g, '');
const num15 = (sel, prop) => Number(((rule15(sel).match(new RegExp(`(^|[;\\s])${prop}:\\s*(-?[\\d.]+)`)) || [])[2]));
// Widths, estimated (textWidth, +10 %): buttons of the touch layout (style.css html.touch .btn / .small / .big)
const BTN = { btn: { font: 22, pad: 26 }, small: { font: 22, pad: 22 }, big: { font: 32, pad: 48 } };
const est = (s, size) => textWidth(s, size) * 1.1;
const btnW = (n) => {
  const b = has(n, 'big') ? BTN.big : has(n, 'small') ? BTN.small : BTN.btn;
  return est(textOf(n), b.font) + b.pad * 2 + 2;
};
// width of a line: buttons, labels (row-label: at least 90 px, .wide: no minimum) and text, with the gaps between
const lineW = (n, gap = 12) => {
  if (has(n, 'btn')) return btnW(n);
  if (has(n, 'row-label')) return Math.max(has(n, 'wide') ? 0 : 90, est(textOf(n), TOUCH.title.text));
  if (has(n, 'title-pair')) return elems(n).reduce((a, k) => a + lineW(k), 0) + TOUCH.title.pairGap * (elems(n).length - 1);
  if (has(n, 'title-row') || has(n, 'endings')) {
    const ks = elems(n);
    return ks.reduce((a, k) => a + lineW(k) + (has(k, 'progress') && !has(k, 'endings') ? 12 : 0), 0) + gap * (ks.length - 1);
  }
  if (has(n, 'mark')) return est(textOf(n), TOUCH.title.text);
  return est(textOf(n), TOUCH.title.text);
};
// lines a text takes in a box this wide (each \n line at least one)
const linesIn = (s, size, w) => String(s).split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(est(l, size) / w)), 0);
{
  section('touch title / pause fit');
  const T = TOUCH.title;
  const P = TOUCH.pause;
  const B = P.board;
  const H = TOUCH.screenH;
  const langWas = getLang();
  setTouchText(true);
  setTouchLayout(true);
  // the parts of the title, top to bottom, and their heights (absolute REC and the How to play panel take none)
  const titleH = {
    'title-name': T.nameLine, 'title-tag': T.tag, 'title-prompt': T.prompt, 'title-pair title-start': T.start, 'title-pair': T.row,
    'title-row': T.row, 'title-row endings-row': T.marks, 'title-notice': T.notice, 'title-foot': T.foot,
  };
  const bad = { tall: [], wide: [], shape: [], unknown: [] };
  let titles = 0;
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const st of TITLE_STATES) {
      const tag = `${lang} ${st.name}`;
      const wrap = elems(parseHtml(titleHtml(st.o)))[0];
      const flow = elems(wrap).filter((k) => !has(k, 'title-rec') && !has(k, 'howto'));
      const hs = flow.map((k) => titleH[k.cls]);
      if (hs.some((h) => !(h > 0))) bad.unknown.push(`${tag}: ${flow.map((k) => k.cls).join(' / ')}`);
      const total = T.pad * 2 + hs.reduce((a, b) => a + b, 0) + T.gap * (flow.length - 1);
      titles++;
      if (!(total <= H)) bad.tall.push(`${tag}: ${total}px`);
      // the lines: Start (+ nights) or the prompt, sound (+ volume), language + scares, how to play + archive
      const pairs = flow.filter((k) => k.cls === 'title-pair');
      const p1 = pairs[0] ? findAll(pairs[0], () => true).map((k) => k.cls) : [];
      const inPair = (i, attr) => pairs[i] && new RegExp(attr).test(JSON.stringify(pairs[i]));
      const s1 = pairs.length === 2 && elems(pairs[0]).length === (st.o.sound === 'on' ? 2 : 1) && elems(pairs[1]).length === 2;
      const html = titleHtml(st.o);
      const okKinds =
        s1 &&
        /data-sound/.test(html.slice(html.indexOf('title-pair">'), html.indexOf('title-pair">', html.indexOf('title-pair">') + 1))) &&
        (st.o.sound === 'on') === /data-volume/.test(html) &&
        /data-lang[\s\S]*data-scare/.test(html.slice(html.lastIndexOf('title-pair">'))) &&
        !inPair(1, 'data-sound') &&
        p1.length > 0;
      const start = flow.find((k) => k.cls === 'title-pair title-start');
      const okHead = st.o.sound ? !!start && /start-btn/.test(JSON.stringify(start)) && (st.o.nights || [1]).length > 1 === /data-night/.test(JSON.stringify(start)) : flow.some((k) => k.cls === 'title-prompt') && !start;
      const howRow = flow.find((k) => k.cls === 'title-row');
      const okHow = !!howRow && /howto-btn/.test(JSON.stringify(howRow)) && /archive-btn/.test(JSON.stringify(howRow));
      const order = flow.map((k) => k.cls);
      const okOrder = order.indexOf('title-pair') > order.indexOf(st.o.sound ? 'title-pair title-start' : 'title-prompt') && order.indexOf('title-row') > order.lastIndexOf('title-pair') && order[order.length - 1] === 'title-foot' && order.includes('title-notice');
      if (!(okKinds && okHead && okHow && okOrder)) bad.shape.push(`${tag}: ${order.join(' / ')}`);
      for (const k of flow.filter((x) => /title-pair|title-row/.test(x.cls))) {
        const w = k.cls === 'title-pair title-start' ? elems(k).reduce((a, x) => a + lineW(x), 0) + T.pairGap * (elems(k).length - 1) : lineW(k);
        if (w > 1280 - 2 * 40) bad.wide.push(`${tag}: ${k.cls} ${Math.round(w)}px`);
      }
    }
  }
  check('touch title: every state laid out from known parts', titles === 12 && bad.unknown.length === 0, bad.unknown.slice(0, 3).join(' | '));
  check(`touch title: fits in ${H} px, en + ja, before / after the sound, later nights (no scrolling)`, bad.tall.length === 0, bad.tall.join(' | '));
  check('touch title: Start (nights beside it) over sound + volume / language + scares / how to play + archive', bad.shape.length === 0, bad.shape.slice(0, 3).join(' | '));
  check('touch title: each line fits across the screen (estimated)', bad.wide.length === 0, bad.wide.slice(0, 4).join(' | '));
  // the worst case, written out: 16 + 72 + 32 + 96 + 3 x 84 + 32 + 28 + 24 + 16, with 8 gaps of 12 (memo 32)
  check(
    'touch CSS: title text as laid out (memo 32: 26 px)',
    num15('html.touch .title-tag, html.touch .title-prompt, html.touch .row-label, html.touch .progress', 'font-size') === T.text && T.text === 26 &&
      T.tag > T.text && T.prompt > T.text && T.marks > T.text,
  );
  const most = T.pad * 2 + T.nameLine + T.tag + T.start + 3 * T.row + T.marks + T.notice + T.foot + 8 * T.gap;
  check('touch title: the fullest title adds up under 720 px', most <= H && H === 720 && T.name === 64, `${most}px`);
  check('touch title: buttons stay finger-sized (84 px+), Start the biggest', T.row >= TOUCH.minPress && T.start > T.row && num15('html.touch .btn.big', 'min-height') === T.start && num15('html.touch .btn', 'min-height') === T.row && num15('html.touch .btn.small', 'min-height') === T.row);
  check(
    'touch CSS: title parts as laid out',
    num15('html.touch .title-wrap', 'gap') === T.gap &&
      /padding:\s*16px 0/.test(rule15('html.touch .title-wrap')) && T.pad === 16 &&
      num15('html.touch .title-name', 'font-size') === T.name && num15('html.touch .title-name', 'line-height') === T.nameLine &&
      num15('html.touch .title-tag', 'line-height') === T.tag && /margin:\s*0/.test(rule15('html.touch .title-tag')) &&
      num15('html.touch .title-prompt', 'line-height') === T.prompt &&
      num15('html.touch .title-pair', 'height') === T.row && num15('html.touch .title-pair', 'gap') === T.pairGap &&
      num15('html.touch .title-pair.title-start', 'height') === T.start &&
      num15('html.touch .title-wrap .title-row', 'height') === T.row &&
      num15('html.touch .title-wrap .endings-row', 'height') === T.marks &&
      num15('html.touch .title-notice', 'line-height') === T.notice && /margin:\s*0/.test(rule15('html.touch .title-notice')) &&
      num15('html.touch .title-foot', 'line-height') === T.foot && /position:\s*static/.test(rule15('html.touch .title-foot')) && num15('html.touch .title-foot', 'margin-top') === 0,
  );
  check('touch CSS: title and pause buttons on one line each', /white-space:\s*nowrap/.test(rule15('html.touch .title-wrap .btn, html.touch .pause-wrap .btn')));

  // pause: two columns
  const ruleW = P.rulesW - 2 * (B.padX + B.border) - B.ruleFont * B.indent;
  const ctrlW = P.rulesW - 2 * (B.padX + B.border);
  const pbad = { tall: [], wide: [], shape: [], wrap: [] };
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const [r, so] of PAUSE_STATES) {
      const tag = `${lang} ${so.on ? 'sound on' : 'sound off'}`;
      const wrap = elems(parseHtml(pauseHtml(r, so)))[0];
      const cols = elems(wrap);
      const side = cols[0] && elems(cols[0]).find((k) => k.cls === 'pause-side');
      const rules = cols[0] && elems(cols[0]).find((k) => k.cls === 'pause-rules');
      if (!(cols.length === 1 && cols[0].cls === 'pause-cols' && side && rules)) {
        pbad.shape.push(`${tag}: ${cols.map((k) => k.cls).join(' / ')}`);
        continue;
      }
      const left = elems(side);
      const leftCls = left.map((k) => k.tag === 'h2' ? 'h2' : k.cls);
      const html = pauseHtml(r, so);
      if (!(leftCls.join(',') === 'h2,title-row,title-row,title-row,title-row,seed' && /resume-btn[\s\S]*quit-btn[\s\S]*data-psound[\s\S]*data-volume[\s\S]*data-scare/.test(JSON.stringify(side)) && /rules-board small/.test(JSON.stringify(rules)) && (html.match(/rules-list/g) || []).length === 1))
        pbad.shape.push(`${tag}: ${leftCls.join(',')}`);
      const leftH = P.h2 + 4 * P.row + P.seed + P.gap * 5;
      // rules: every line may take up to P.wrap lines; check the estimate needs no more
      const ruleLines = HOWTO_RULES.map((k) => linesIn(t(k), B.ruleFont, ruleW));
      const ctrlLines = t('howto.controls').split('\n').map((l) => linesIn(l, B.controlFont, ctrlW));
      if ([...ruleLines, ...ctrlLines].some((n) => n > P.wrap)) pbad.wrap.push(`${tag}: ${ruleLines.join(',')} / ${ctrlLines.join(',')}`);
      const rightH = 2 * (B.padY + B.border) + B.title + B.titleBelow + HOWTO_RULES.length * P.wrap * B.rule + B.listBelow + B.controlsAbove + ctrlLines.length * P.wrap * B.control;
      const total = P.pad * 2 + Math.max(leftH, rightH);
      if (!(total <= H)) pbad.tall.push(`${tag}: ${total}px (left ${leftH}, right ${rightH})`);
      const leftW = Math.max(...left.filter((k) => k.cls === 'title-row').map((k) => lineW(k)));
      if (leftW + P.colGap + P.rulesW > 1280 - 2 * 24) pbad.wide.push(`${tag}: ${Math.round(leftW)} + ${P.colGap} + ${P.rulesW}`);
    }
  }
  check('touch pause: two columns, buttons + settings left, the rules right', pbad.shape.length === 0, pbad.shape.slice(0, 3).join(' | '));
  check(`touch pause: fits in ${H} px, en + ja (no scrolling)`, pbad.tall.length === 0, pbad.tall.join(' | '));
  check(`touch pause: each rule / control line takes ${P.wrap} lines at most (estimated)`, pbad.wrap.length === 0, pbad.wrap.join(' | '));
  check('touch pause: both columns fit across the screen (estimated)', pbad.wide.length === 0, pbad.wide.join(' | '));
  check('touch pause: buttons stay finger-sized (84 px+)', P.row >= TOUCH.minPress && num15('html.touch .pause-side .title-row', 'height') === P.row);
  check(
    'touch CSS: pause parts as laid out',
    /padding:\s*24px 0/.test(rule15('html.touch .pause-wrap')) && P.pad === 24 &&
      num15('html.touch .pause-wrap h2', 'line-height') === P.h2 &&
      num15('html.touch .pause-cols', 'gap') === P.colGap && num15('html.touch .pause-side', 'gap') === P.gap &&
      num15('html.touch .pause-rules', 'width') === P.rulesW && num15('html.touch .seed', 'line-height') === P.seed &&
      /padding:\s*12px 22px/.test(rule15('html.touch .pause-rules .rules-board.small')) && B.padY === 12 && B.padX === 22 &&
      num15('html.touch .pause-rules .rules-board.small', 'border-width') === B.border &&
      num15('html.touch .pause-rules .rules-board.small .rules-title', 'line-height') === B.title &&
      num15('html.touch .pause-rules .rules-board.small .rules-title', 'padding-bottom') + num15('html.touch .pause-rules .rules-board.small .rules-title', 'margin-bottom') + num15('html.touch .pause-rules .rules-board.small .rules-title', 'border-bottom-width') === B.titleBelow &&
      num15('html.touch .pause-rules .rules-board.small .rules-list', 'line-height') === B.rule && num15('html.touch .pause-rules .rules-board.small .rules-list', 'margin-bottom') === B.listBelow &&
      num15('html.touch .pause-rules .rules-board.small .rules-controls', 'line-height') === B.control &&
      num15('html.touch .pause-rules .rules-board.small .rules-controls', 'padding-top') + num15('html.touch .pause-rules .rules-board.small .rules-controls', 'border-top-width') === B.controlsAbove &&
      num15('html.touch .rules-board.small .rules-list', 'font-size') === B.ruleFont && num15('html.touch .rules-board.small .rules-controls', 'font-size') === B.controlFont,
  );
  check('touch CSS: the title / pause frames still scroll if ever needed (a fallback)', /overflow-y:\s*auto/.test(rule15('html.touch .title-wrap, html.touch .result-wrap, html.touch .pause-wrap, html.touch .intro-wrap.with-log')));

  // the other full screens, by the same sums
  const I = TOUCH.intro;
  const ibad = [];
  for (const lang of ['en', 'ja']) {
    for (const l of logs) {
      const text = l.blank ? '' : l[lang];
      const page = l.blank ? I.pageY + I.head + 220 : I.pageY + I.head + linesIn(text, I.font, I.pageW - I.pageX) * I.line;
      const total = I.pad * 2 + I.night + I.gap + Math.max(I.pageMin, page) + I.gap + I.begin;
      if (!(total <= H)) ibad.push(`${lang} night ${l.night}: ${total}px`);
    }
  }
  check(`touch security log: NIGHT n, the page and Begin fit in ${H} px (estimated, en + ja)`, ibad.length === 0, ibad.join(' | '));
  check(
    'touch CSS: security log as laid out',
    num15('html.touch .intro-wrap.with-log .intro-night', 'line-height') === I.night && num15('.intro-wrap.with-log', 'gap') === I.gap &&
      num15('html.touch .log-page', 'width') === I.pageW && num15('.log-page', 'min-height') === I.pageMin &&
      /padding:\s*24px 36px 30px/.test(rule15('.log-page')) && I.pageY === 54 && I.pageX === 72 &&
      num15('html.touch .log-head', 'line-height') + num15('.log-head', 'margin-bottom') === I.head &&
      num15('html.touch .log-text', 'font-size') === I.font && num15('html.touch .log-text', 'line-height') === I.line &&
      num15('html.touch .btn', 'min-height') === I.begin && /padding:\s*24px 0/.test(rule15('html.touch .title-wrap, html.touch .result-wrap, html.touch .pause-wrap, html.touch .intro-wrap.with-log')) && I.pad === 24,
  );
  // R's last entry: kept clear of "Tap to continue" at the bottom (about 50 px)
  const L = TOUCH.lastLog;
  const lbad = [];
  for (const lang of ['en', 'ja']) {
    const total = L.padY + L.head + linesIn(lastLog[lang], L.font, L.w - L.padX) * L.line;
    if (!(total <= H - 2 * 50)) lbad.push(`${lang}: ${total}px`);
  }
  check(`touch ending: R's last entry fits in ${H} px, clear of the hint (estimated, en + ja)`, lbad.length === 0, lbad.join(' | '));
  check(
    "touch CSS: R's last entry as laid out",
    num15('html.touch .ending-part .log-page.last-log', 'width') === L.w && num15('html.touch .ending-part.end-log', 'max-width') >= L.w &&
      /padding:\s*16px 40px 20px/.test(rule15('html.touch .ending-part .log-page.last-log')) && L.padY === 36 && L.padX === 80 &&
      num15('html.touch .ending-part .log-page.last-log .log-text', 'line-height') === L.line && L.head === I.head &&
      num15('html.touch .ending-part .log-page.last-log .log-text', 'font-size') === L.font && L.font > 22,
  );
  // the duty record, the result (no new cards / lost) and the other parts of the ending: short, with text lines
  // taken at 1.3 x their size (line-height: normal) they stay well under 720 px. New archive cards on the result
  // screen scroll in their frame, as the archive does.
  const dbad = [];
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    // memo 32: rows 28 px, the drawer line 26 px (html.touch .duty-row / .duty-drawer); 7 rows with the plaque
    const rowF = num15('html.touch .duty-row', 'font-size');
    const drawF = num15('html.touch .ending-part .duty-drawer', 'font-size');
    const duty = 22 + 26 + I.head + 7 * (rowF * 1.3 + 14 + 1) + 22 + linesIn(t('ending.drawer', { n: cards.length - 1, total: cards.length }), drawF, 900) * drawF * 1.5;
    if (!(duty <= H)) dbad.push(`${lang} duty ${duty}`);
    const clear = 24 * 2 + 60 * 1.3 + 24 * 1.3 + 26 + 3 * 24 * 1.7 + 84 + 4 * 16;
    if (!(clear <= H)) dbad.push(`${lang} clear ${clear}`);
    // linesIn counts each \n line: the ending line's two sentences (+ 18 px between them)
    const longest = Math.max(...['ending.restore', 'ending.keep', 'ending.common', 'ending.onemore'].map((k) => linesIn(t(k), 30, 960)));
    const line = 56 * 1.3 + 24 + longest * 30 * 1.6 + 18;
    if (!(line <= H)) dbad.push(`${lang} ending line ${line}`);
  }
  check(`touch duty record, result and ending lines fit in ${H} px (estimated)`, dbad.length === 0, dbad.join(' | '));
  setLang(langWas);
  setTouchText(false);
  setTouchLayout(false);
  check('touch off again: PC title and pause markup as before', fingerprint(pcScreensText()) === PC_SCREENS_PRINT);
}

// ---------- memo 31: dawn with new cards. Touch: two columns, the buttons always in view ----------
// The result screen rendered into a stand-in element; the card pager's own content is put back in its box.
const resultHtml = (res) => {
  const pager = { innerHTML: '', querySelectorAll: () => [] };
  const el = { innerHTML: '', querySelector: (s) => (s === '.card-pager' ? pager : node()), querySelectorAll: () => [] };
  renderResult(el, res, { onNext: noop, onRetry: noop, onTitle: noop });
  return el.innerHTML.replace('<div class="card-pager"></div>', `<div class="card-pager">${pager.innerHTML}</div>`);
};
const longCard = [...cards].sort((a, b) => {
  const len = (c) => Object.values(cardText(c, 'ja')).join('').length + Object.values(cardText(c, 'en')).join('').length;
  return len(b) - len(a);
})[0];
const RESULT_STATES = [
  { name: 'night 1, no cards', r: { cleared: true, night: 1, found: 3, missed: 0, falseReports: 0, cards: [] } },
  { name: 'night 2, one card', r: { cleared: true, night: 2, found: 4, missed: 1, falseReports: 2, cards: [cards[0]] } },
  { name: 'night 3, three cards', r: { cleared: true, night: 3, found: 12, missed: 10, falseReports: 11, cards: [longCard, cards[1], cards[2]] } },
  { name: 'night 4, five cards', r: { cleared: true, night: 4, found: 7, missed: 2, falseReports: 1, cards: cards.slice(3, 8) } },
  { name: 'night 5 (last), two cards', r: { cleared: true, night: 5, found: 9, missed: 0, falseReports: 0, cards: cards.slice(8, 10), last: true } },
  { name: 'lost on night 2', r: { cleared: false, night: 2 } },
];
const resultText = () => {
  const langWas = getLang();
  let s = '';
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const st of RESULT_STATES) s += resultHtml(st.r);
  }
  setLang(langWas);
  return s;
};
// taken before memo 31 (the PC result screen must stay exactly as it was)
const PC_RESULT_PRINT = 'de842a5';
{
  section('touch result fit');
  setTouchText(false);
  setTouchLayout(false);
  const pcPrint = fingerprint(resultText());
  check('PC (no touch): result screen markup exactly as before', pcPrint === PC_RESULT_PRINT, pcPrint);
  const pcByState = {};
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const st of RESULT_STATES) pcByState[`${lang} ${st.name}`] = resultHtml(st.r);
  }
  const R = TOUCH.result;
  const H = TOUCH.screenH;
  const langWas = getLang();
  setTouchText(true);
  setTouchLayout(true);
  const bad = { shape: [], same: [], tall: [], wide: [] };
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    for (const st of RESULT_STATES) {
      const tag = `${lang} ${st.name}`;
      const html = resultHtml(st.r);
      const withCards = st.r.cleared && st.r.cards.length > 0;
      // no new cards, or lost: the same screen as before (and as on PC)
      if (!withCards) {
        if (html !== pcByState[tag]) bad.same.push(tag);
        continue;
      }
      const wrap = elems(parseHtml(html))[0];
      const cols = elems(wrap);
      const side = cols[0] && elems(cols[0]).find((k) => k.cls === 'result-side');
      const right = cols[0] && elems(cols[0]).find((k) => k.cls === 'result-cards');
      if (!(has(wrap, 'with-cards') && cols.length === 1 && cols[0].cls === 'result-cols' && side && right && elems(cols[0])[0] === side)) {
        bad.shape.push(`${tag}: ${cols.map((k) => k.cls).join(' / ')}`);
        continue;
      }
      const left = elems(side).map((k) => (k.tag === 'h2' || k.tag === 'p' ? k.tag : k.cls));
      const btns = elems(side).find((k) => has(k, 'result-btns'));
      const btnList = btns ? elems(btns) : [];
      const okBtns = btnList.length === (st.r.last ? 1 : 2) && (st.r.last || has(btnList[0], 'next-btn')) && has(btnList[btnList.length - 1], 'title-btn');
      const pager = elems(right).find((k) => k.cls === 'card-pager');
      const inPager = pager ? elems(pager).map((k) => k.cls) : [];
      const okRight = elems(right)[0] && has(elems(right)[0], 'cards-title') && pager && inPager[0] === 'card' && (st.r.cards.length > 1 ? inPager[1] === 'title-row pager-nav' : inPager.length === 1);
      if (!(left.join(',') === 'h2,p,stats,title-row result-btns' && okBtns && okRight && elems(findAll(side, (k) => has(k, 'stats'))[0]).length === 3))
        bad.shape.push(`${tag}: ${left.join(',')} | ${inPager.join(',')}`);
      // the left column, top to bottom: it must fit in 720 px with no scrolling
      const nBtn = btnList.length;
      const leftH = R.pad * 2 + R.h2 + R.sub + 3 * R.stat + nBtn * R.row + (nBtn - 1) * R.btnGap + 3 * R.gap;
      if (!(leftH <= H)) bad.tall.push(`${tag}: ${leftH}px`);
      // and its widest line within sideW (estimated): the sub line (R.subFont), the stats (R.statFont), the buttons
      const widest = Math.max(
        est(t('clear.sub', { n: st.r.night }), R.subFont),
        ...['clear.found', 'clear.missed', 'clear.false'].map((k) => est(t(k, { n: 99 }), R.statFont)),
        ...btnList.map((b) => btnW(b)),
        est(t('clear.title'), 44),
      );
      if (!(widest <= R.sideW)) bad.wide.push(`${tag}: ${Math.round(widest)}px`);
    }
  }
  const cardsW = 1280 - 2 * R.padX - R.sideW - R.colGap;
  check('touch result with cards: two columns, heading + stats + buttons left, the cards right', bad.shape.length === 0, bad.shape.slice(0, 3).join(' | '));
  check('touch result without cards / lost: the same screen as before', bad.same.length === 0, bad.same.join(' | '));
  check(`touch result: the left column (buttons too) fits in ${H} px, en + ja (no scrolling)`, bad.tall.length === 0, bad.tall.join(' | '));
  check('touch result: the left column is wide enough for its lines (estimated)', bad.wide.length === 0, bad.wide.join(' | '));
  check('touch result: the card column keeps room for a card (two pictures and the name)', cardsW >= 640, `${cardsW}px`);
  check('touch result: buttons stay finger-sized (84 px+)', R.row >= TOUCH.minPress && num15('html.touch .btn', 'min-height') === R.row);
  check(
    'touch CSS: result columns as laid out',
    num15('html.touch .result-wrap.with-cards', 'padding-left') === R.padX && num15('html.touch .result-wrap.with-cards', 'padding-right') === R.padX &&
      /padding-top:\s*24px/.test(rule15('html.touch .result-wrap.with-cards')) && /padding-bottom:\s*24px/.test(rule15('html.touch .result-wrap.with-cards')) && R.pad === 24 &&
      num15('html.touch .result-cols', 'gap') === R.colGap &&
      num15('html.touch .result-side', 'width') === R.sideW && num15('html.touch .result-side', 'gap') === R.gap &&
      num15('html.touch .result-side h2', 'line-height') === R.h2 && num15('html.touch .result-side p', 'line-height') === R.sub &&
      num15('html.touch .result-side .stats', 'line-height') === R.stat && /margin:\s*0/.test(rule15('html.touch .result-side .stats')) &&
      num15('html.touch .result-wrap p, html.touch .stats', 'font-size') === R.subFont && num15('html.touch .result-wrap.with-cards .stats', 'font-size') === R.statFont &&
      R.sub > R.subFont && R.stat > R.statFont &&
      /flex-direction:\s*column/.test(rule15('html.touch .result-side .result-btns')) && num15('html.touch .result-side .result-btns', 'gap') === R.btnGap,
  );
  check(
    'touch CSS: only the card scrolls (outer frame does not), ◀ ▶ stay under it',
    /overflow:\s*hidden/.test(rule15('html.touch .result-wrap.with-cards')) &&
      /overflow-y:\s*auto/.test(rule15('html.touch .result-cards .card')) && /touch-action:\s*pan-y/.test(rule15('html.touch .result-cards .card')) &&
      /min-height:\s*0/.test(rule15('html.touch .result-cards .card')) && /min-height:\s*0/.test(rule15('html.touch .result-cards .card-pager')) &&
      /min-height:\s*0/.test(rule15('html.touch .result-cards')) && /flex:\s*none/.test(rule15('html.touch .result-cards .pager-nav')),
  );
  setLang(langWas);
  setTouchText(false);
  setTouchLayout(false);
  check('touch off again: PC result markup as before', fingerprint(resultText()) === PC_RESULT_PRINT);
}

// ---------- memo 24: the finale popup (3 lines + 2 buttons) and the longer ja texts fit ----------
section('finale popup / log fit');
{
  const H = TOUCH.screenH;
  // the popup's sizes, from style.css (PC and html.touch)
  check(
    'popup CSS: the question keeps its line breaks, the finale popup is never squeezed',
    /white-space:\s*pre-line/.test(rule15('.popup-q')) && /width:\s*max-content/.test(rule15('.popup.choice')) &&
      /classList\.toggle\('choice', choice\)/.test(readFileSync(join(ROOT, 'src/camera.js'), 'utf8')),
  );
  const PC = { padY: 10, padX: 12, q: num15('.popup-q', 'font-size'), lh: num15('.popup-q', 'line-height'), qBelow: num15('.popup-q', 'margin-bottom'), font: 16, btnPad: 14, btnH: 16 * 1.3 + 8 * 2 + 2, gap: num15('.popup-btns', 'gap'), minW: 0 };
  const TC = { padY: 14, padX: 16, q: num15('html.touch .popup-q', 'font-size'), lh: PC.lh, qBelow: num15('html.touch .popup-q', 'margin-bottom'), font: 22, btnPad: 22, btnH: TOUCH.minPress + 2, gap: num15('html.touch .popup-btns', 'gap'), minW: num15('html.touch .popup .btn', 'min-width') };
  check('popup CSS: sizes as estimated', /padding:\s*10px 12px/.test(rule15('.popup')) && /padding:\s*14px 16px/.test(rule15('html.touch .popup')) && /padding:\s*8px 14px/.test(rule15('.btn.small')) && num15('.btn.small', 'font-size') === PC.font && num15('html.touch .btn.small', 'font-size') === TC.font && /padding:\s*10px 22px/.test(rule15('html.touch .btn.small')) && PC.lh === 1.4);
  const pbad = [];
  for (const [mode, P] of [['PC', PC], ['touch', TC]]) {
    for (const lang of ['en', 'ja']) {
      const q = dict[lang]['finale.ask'].split('\n');
      const btns = ['finale.restore', 'finale.keep'].map((k) => Math.max(P.minW, est(dict[lang][k], P.font) + P.btnPad * 2 + 2));
      const w = Math.max(...q.map((l) => est(l, P.q)), btns[0] + btns[1] + P.gap) + P.padX * 2 + 2;
      const h = q.length * P.q * P.lh + P.qBelow + P.btnH + P.padY * 2 + 2;
      // placePopup: 8 px kept at each side, 18 px above (it opens 10 px over the point)
      if (!(w <= FEED.w - 16 && h + 18 <= FEED.h)) pbad.push(`${mode} ${lang}: ${Math.round(w)} x ${Math.round(h)}`);
    }
  }
  check(`finale popup: 3 lines + 2 buttons inside the ${FEED.w} x ${FEED.h} feed (PC + touch, en + ja, estimated)`, pbad.length === 0, pbad.join(' | '));

  // PC: the security log and R's last entry fit in 720 px (style.css .log-page / .log-text / .last-log)
  const lbad = [];
  const page = { w: num15('.log-page', 'width'), padY: 24 + 30, padX: 36 * 2, head: 13 * 1.3 + num15('.log-head', 'margin-bottom'), font: num15('.log-text', 'font-size'), lh: num15('.log-text', 'line-height') };
  const last = { w: num15('.log-page.last-log', 'width'), padY: 20 + 24, padX: 40 * 2, font: num15('.log-page.last-log .log-text', 'font-size'), lh: num15('.log-page.last-log .log-text', 'line-height') };
  check('PC CSS: log page as estimated', page.w === 760 && /padding:\s*24px 36px 30px/.test(rule15('.log-page')) && last.w === 840 && /padding:\s*20px 40px 24px/.test(rule15('.log-page.last-log')) && page.lh > 1 && last.lh > 1);
  for (const lang of ['en', 'ja']) {
    for (const l of logs.filter((x) => !x.blank)) {
      const text = page.padY + page.head + linesIn(l[lang], page.font, page.w - page.padX) * page.font * page.lh;
      // NIGHT n (44 px), two gaps of 18 px, Begin (a button about 50 px), 24 px around
      const total = 24 * 2 + 44 * 1.3 + 18 * 2 + Math.max(300, text) + 50;
      if (!(total <= H)) lbad.push(`${lang} night ${l.night}: ${Math.round(total)}px`);
    }
    const lastH = last.padY + page.head + linesIn(lastLog[lang], last.font, last.w - last.padX) * last.font * last.lh;
    if (!(lastH <= H - 2 * 50)) lbad.push(`${lang} last entry: ${Math.round(lastH)}px`);
  }
  check(`PC security log and R's last entry fit in ${H} px (estimated, en + ja)`, lbad.length === 0, lbad.join(' | '));
}

// ---------- memo 28: the security log in the archive ----------
section('archive: security log');
{
  const langWas = getLang();
  const entriesOf = (s) => logEntries(logs, lastLog, { readable: (n) => logReadable(s, n), trueEnding: s.trueEnding === true });
  const rowNames = (s) => [...logListHtml(entriesOf(s)).matchAll(/<span class="archive-name">([^<]*)<\/span>/g)].map((m) => m[1]);
  const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const pageText = (html) => {
    const m = html.match(/<div class="log-text">([\s\S]*?)<\/div>/);
    return m ? unesc(m[1]) : null;
  };
  const NAMES = {
    en: ['Night 1', 'Night 2', 'Night 3', 'Night 4', 'Night 5', 'R’s last entry'],
    ja: ['1夜目', '2夜目', '3夜目', '4夜目', '5夜目', 'R の最後の記録'],
  };
  const UNKNOWN = { en: '???', ja: '？？？' };
  for (const lang of ['en', 'ja']) {
    setLang(lang);
    const U = UNKNOWN[lang];
    // nothing played
    const fresh = normalize(null);
    check(`log list (${lang}): 6 rows`, entriesOf(fresh).length === 6 && rowNames(fresh).length === 6);
    check(`log list (${lang}): a fresh save -> all 6 rows ${U}`, rowNames(fresh).every((n) => n === U), rowNames(fresh).join());
    check(`log list (${lang}): not read -> "${t('archive.log.unread')}" only`, entriesOf(fresh).every((e) => logDetailHtml(e) === `<div class="card locked"><div class="card-name">${t('archive.log.unread')}</div></div>`));
    check(`log list (${lang}): the unread wording`, t('archive.log.unread') === (lang === 'en' ? 'Not read yet' : 'まだ読んでいない'));
    // played up to night 3 (night 3 started, nights 1-2 cleared), and a save from before logsRead (night 3 cleared)
    const to3 = normalize({ clearedNight: 2, logsRead: [1, 2, 3] });
    const old3 = normalize({ clearedNight: 3 });
    for (const [what, s] of [['night 3 started', to3], ['older save, night 3 cleared', old3]]) {
      const names = rowNames(s);
      check(`log list (${lang}, ${what}): nights 1-3 readable, 4, 5 and the last entry ${U}`, names.join('|') === [...NAMES[lang].slice(0, 3), U, U, U].join('|'), names.join('|'));
    }
    // played up to night 5: the blank page
    const to5 = normalize({ clearedNight: 4, logsRead: [1, 2, 3, 4, 5] });
    const e5 = entriesOf(to5)[4];
    const blank = logDetailHtml(e5);
    check(`log list (${lang}, night 5 started): night 5 can be chosen`, e5.open && rowNames(to5)[4] === NAMES[lang][4] && rowNames(to5)[5] === U);
    check(`log list (${lang}): night 5 is the paper only, with the blank note`, blank === `<div class="log-page blank"><div class="log-blank">${t('archive.log.blank')}</div></div>` && !blank.includes('log-text') && !blank.includes('log-head'), blank);
    check(`log list (${lang}): the blank note wording`, t('archive.log.blank') === (lang === 'en' ? '(This page is blank.)' : '（このページは白紙）'));
    // the true ending seen
    const done = normalize({ clearedNight: 5, logsRead: [1, 2, 3, 4, 5], trueEnding: true, endings: ['keep'] });
    check(`log list (${lang}, true ending seen): all 6 rows by name`, rowNames(done).join('|') === NAMES[lang].join('|'), rowNames(done).join('|'));
    check(`log list (${lang}): R's last entry on its paper`, logDetailHtml(entriesOf(done)[5]) === lastLogHtml(lastLog) && pageText(logDetailHtml(entriesOf(done)[5])) === lastLog[lang]);
    check(`log list (${lang}): without the true ending the last entry stays ${U}`, !entriesOf(normalize({ clearedNight: 5, logsRead: [1, 2, 3, 4, 5] }))[5].open);
    // the pages are data/logs.js, word for word, in the language chosen, on the night start's paper
    const textBad = [1, 2, 3, 4].filter((n) => {
      const html = logDetailHtml(entriesOf(done)[n - 1]);
      return !html.startsWith('<div class="log-page">') || !html.includes(`<div class="log-head">${t('intro.log', { n })}</div>`) || pageText(html) !== logFor(n)[lang];
    });
    check(`log pages (${lang}) are data/logs.js word for word`, textBad.length === 0, textBad.join());
    // tabs
    const cardsView = archiveHtml('cards', { cards, opened: ['trex-upright'], logs: entriesOf(done) });
    const logsView = archiveHtml('logs', { cards, opened: ['trex-upright'], logs: entriesOf(done) });
    check(`tabs (${lang}): ${t('archive.tab.cards')} / ${t('archive.tab.logs')}`, t('archive.tab.cards') === (lang === 'en' ? 'Theory cards' : '学説カード') && t('archive.tab.logs') === (lang === 'en' ? 'Security log' : '警備日誌'));
    check(`tabs (${lang}): the cards tab is the card list as before, with the card count`, cardsView.includes(`<div class="archive-list">${archiveListHtml(cards, ['trex-upright'])}</div>`) && cardsView.includes('class="archive-count"') && /class="btn small selected" data-tab="cards"/.test(cardsView) && /class="btn small ghost" data-tab="logs"/.test(cardsView));
    check(`tabs (${lang}): the log tab lists the 6 rows, no card count`, logsView.includes(`<div class="archive-list">${logListHtml(entriesOf(done))}</div>`) && !logsView.includes('archive-count') && /class="btn small selected" data-tab="logs"/.test(logsView));
    check(`log rows (${lang}): the list's row class, as the cards (memo 20)`, (logListHtml(entriesOf(done)).match(/class="archive-item log-item/g) || []).length === 6);
  }
  check('tabs: theory cards first, then the security log', ARCHIVE_TABS.join() === 'cards,logs');
  check('tabs: ArrowLeft / ArrowRight, stopping at the ends', archiveTabStep('ArrowRight', 'cards') === 'logs' && archiveTabStep('ArrowRight', 'logs') === 'logs' && archiveTabStep('ArrowLeft', 'logs') === 'cards' && archiveTabStep('ArrowLeft', 'cards') === 'cards' && archiveTabStep('ArrowUp', 'cards') === null);
  check('i18n: the new archive keys in en and ja', ['archive.tab.cards', 'archive.tab.logs', 'archive.log.night', 'archive.log.unknown', 'archive.log.unread', 'archive.log.blank', 'lastlog.title'].every((k) => typeof dict.en[k] === 'string' && typeof dict.ja[k] === 'string'));
  check('logRowName: night / last entry / unknown', (setLang('en'), logRowName({ night: 2, open: true }) === 'Night 2' && logRowName({ night: null, open: true }) === 'R’s last entry' && logRowName({ night: 1, open: false }) === '???'));
  // the save: logsRead (default empty, broken -> empty, kept through JSON, gone with ?reset)
  const storageSrc = readFileSync(join(ROOT, 'src/storage.js'), 'utf8');
  const mainSrc = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  check('logsRead: default empty, broken -> empty, kept through JSON', normalize(null).logsRead.length === 0 && [null, 'x', 3, { a: 1 }].every((v) => normalize({ logsRead: v }).logsRead.length === 0) && normalize(JSON.parse(JSON.stringify({ logsRead: [1, 2] }))).logsRead.join() === '1,2');
  check('logsRead: in the save (cleared by ?reset with it)', /logsRead: \[\]/.test(storageSrc) && /if \(params\.reset\) storage\.clear\(\);/.test(mainSrc));
  check('main.js: starting a night (its log page) records it', /function startNight[\s\S]*?if \(logFor\(n\) && storage\.addUnique\(saved, 'logsRead', n\)\) persist\(\);[\s\S]*?renderIntro\(/.test(mainSrc));
  check('logReadable: logsRead or a cleared night', logReadable({ logsRead: [4] }, 4) && !logReadable({ logsRead: [4] }, 3) && logReadable({ clearedNight: 3 }, 3) && !logReadable({ clearedNight: 3 }, 4) && !logReadable(null, 1));
  // CSS: the page fits the frame (PC and touch) and scrolls in .archive-detail
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  const rule = (sel) => ((css.match(new RegExp(`(^|\\n)${sel.replace(/[.()*>]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`)) || [])[2] || '').replace(/\/\*[\s\S]*?\*\//g, '');
  check('CSS: the log page as wide as the frame, not tilted (PC)', /width:\s*100%/.test(rule('.archive-detail .log-page')) && /transform:\s*none/.test(rule('.archive-detail .log-page')) && /min-height:\s*0/.test(rule('.archive-detail .log-page')));
  check('CSS: the log page as wide as the frame (touch, not the 1000 px of the night start)', /width:\s*100%/.test(rule('html.touch .archive-detail .log-page')));
  check('CSS: the page scrolls in the frame (PC and touch)', /overflow-y:\s*auto/.test(rule('.archive-detail')) && /touch-action:\s*pan-y/.test(rule('html.touch .howto, html.touch .archive-list, html.touch .archive-detail, html.touch .ending-wrap')));
  check('CSS: the blank note small, in the middle', /justify-content:\s*center/.test(rule('.log-page.blank .log-blank')) && /align-items:\s*center/.test(rule('.log-page.blank .log-blank')));

  // renderArchive with a small stand-in for the DOM: tabs by click and by keys, rows by click
  const mk = (dataset = {}) => ({
    dataset,
    innerHTML: '',
    scrollTop: 0,
    offsetTop: 0,
    offsetHeight: 34,
    clientHeight: 580,
    on: {},
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener(type, fn) {
      (this.on[type] = this.on[type] || []).push(fn);
    },
    focus() {},
  });
  let parts = null;
  let html = '';
  const el = {
    set innerHTML(h) {
      html = h;
      parts = {
        wrap: mk(),
        detail: mk(),
        list: mk(),
        close: mk(),
        rows: [...h.matchAll(/data-row="(\d+)"/g)].map((m) => mk({ row: m[1] })),
        tabs: [...h.matchAll(/data-tab="(\w+)"/g)].map((m) => mk({ tab: m[1] })),
      };
    },
    get innerHTML() {
      return html;
    },
    querySelector: (s) => ({ '.archive-wrap': parts.wrap, '.archive-detail': parts.detail, '.archive-list': parts.list, '.archive-close': parts.close })[s],
    querySelectorAll: (s) => (s === '.archive-item' ? parts.rows : s === '[data-tab]' ? parts.tabs : []),
  };
  const key = (code) => ({ code, preventDefault() {} });
  setLang('ja');
  const s3 = normalize({ clearedNight: 2, logsRead: [1, 2, 3], cards: ['trex-upright'] });
  renderArchive(el, { cards, opened: s3.cards, logs: entriesOf(s3), onClose() {} });
  check('archive opens on the theory cards, as before', /data-tab="cards"/.test(html) && /selected" data-tab="cards"/.test(html) && parts.rows.length === cards.length && parts.detail.innerHTML === cardHtml(cardById('trex-upright')));
  parts.tabs.find((b) => b.dataset.tab === 'logs').on.click[0]();
  check('tab click: the security log, the first readable night shown', /selected" data-tab="logs"/.test(html) && parts.rows.length === 6 && pageText(parts.detail.innerHTML) === logFor(1).ja);
  parts.rows[2].on.click[0]();
  check('row click: night 3 on its paper', pageText(parts.detail.innerHTML) === logFor(3).ja);
  parts.list.on.keydown[0](key('ArrowDown'));
  check('ArrowDown: night 4, not read yet', parts.detail.innerHTML.includes('まだ読んでいない'));
  parts.wrap.on.keydown[0](key('ArrowLeft'));
  check('ArrowLeft: back to the theory cards, list and card as before', /selected" data-tab="cards"/.test(html) && html.includes('archive-count') && parts.rows.length === cards.length && parts.detail.innerHTML === cardHtml(cardById('trex-upright')));
  parts.wrap.on.keydown[0](key('ArrowRight'));
  check('ArrowRight: the security log again, on the row it was on', /selected" data-tab="logs"/.test(html) && parts.detail.innerHTML.includes('まだ読んでいない'));
  setLang('en');
  renderArchive(el, { cards, opened: s3.cards, logs: entriesOf(s3), onClose() {} });
  parts.wrap.on.keydown[0](key('ArrowRight'));
  check('language: the log in English after switching', pageText(parts.detail.innerHTML) === logFor(1).en && html.includes('Security log'));
  setLang(langWas);
}

// ---------- license ----------
section('license');
{
  const licPath = join(ROOT, 'LICENSE');
  const lic = files.includes(licPath) ? readFileSync(licPath, 'utf8').replace(/\r\n/g, '\n') : '';
  check('LICENSE exists', lic.length > 0);
  check('LICENSE: MIT License / Copyright (c) 2026 Rakko & Manabu', lic.includes('MIT License') && lic.includes('Copyright (c) 2026 Rakko & Manabu'));
  const MIT_BODY = [
    'Permission is hereby granted, free of charge, to any person obtaining a copy',
    'of this software and associated documentation files (the "Software"), to deal',
    'in the Software without restriction, including without limitation the rights',
    'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell',
    'copies of the Software, and to permit persons to whom the Software is',
    'furnished to do so, subject to the following conditions:',
    '',
    'The above copyright notice and this permission notice shall be included in all',
    'copies or substantial portions of the Software.',
    '',
    'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR',
    'IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,',
    'FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE',
    'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER',
    'LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,',
    'OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE',
    'SOFTWARE.',
  ].join('\n');
  const PREFACE =
    'This license applies to the source code of The Museum Remembers. It does not apply to the artwork or to the game\'s written text; see the "License" section of README.md.';
  check(
    'LICENSE: preface, then the standard MIT text',
    lic === `${PREFACE}\n\nMIT License\n\nCopyright (c) 2026 Rakko & Manabu\n\n${MIT_BODY}\n`,
  );
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8').replace(/\r\n/g, '\n');
  const m = readme.match(/^## License\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
  check('README: ## License section with MIT and All rights reserved', !!m && m[1].includes('MIT') && m[1].includes('All rights reserved'));
  check('README: License comes after Credits and AI use', readme.indexOf('## Credits and AI use') >= 0 && readme.indexOf('## License') > readme.indexOf('## Credits and AI use'));
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  check('package.json: license MIT, still private', pkg.license === 'MIT' && pkg.private === true);
  const oldNames = new RegExp(['Rakko' + ' Games', 'ラッコ' + 'ゲームス'].join('|'));
  const textFiles = files.filter((f) => /\.(js|json|md|html|css|svg|txt)$/.test(f) || f === licPath);
  const stale = textFiles.filter((f) => oldNames.test(readFileSync(f, 'utf8'))).map((f) => relative(ROOT, f));
  check('no old studio name anywhere', stale.length === 0, stale.join(', '));
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
