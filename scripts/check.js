// npm test — node only, no dependencies.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

import { rooms } from '../data/rooms.js';
import { anomalies } from '../data/anomalies.js';
import { nights, nightConfig, NIGHT_SECONDS } from '../data/nights.js';
import { dict } from '../src/i18n.js';
import { shapes } from '../src/silhouettes.js';
import { AnomalyEngine, SHADOW } from '../src/anomaly-engine.js';
import { Night } from '../src/night.js';
import { parseParams } from '../src/params.js';
import { viewState, formatClock } from '../src/camera.js';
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
  check(`anomaly ${a.id} effect type`, ['old', 'flip', 'vanish', 'duplicate', 'shift', 'label', 'dark'].includes(type), type);
  if (type === 'dark') {
    check(`anomaly ${a.id} dark has no exhibit`, a.exhibit === null);
  } else {
    const ex = room && room.exhibits.find((e) => e.id === a.exhibit);
    check(`anomaly ${a.id} exhibit exists`, !!ex, a.exhibit);
    if (type === 'old') check(`anomaly ${a.id} exhibit has an old look`, !!(ex && ex.look.old));
  }
  if (type === 'label') check(`anomaly ${a.id} label key`, a.effect.labelKey in dict.en, a.effect.labelKey);
}
const theory = anomalies.filter((a) => a.kind === 'theory');
check('10 theory anomalies', theory.length === 10, String(theory.length));
for (const id of ['trex-upright', 'iguanodon-horn', 'raptor-scaly', 'bronto-label', 'elasmo-head', 'diplo-sprawl', 'brachio-swamp', 'stego-flat', 'spino-upright', 'ovi-label'])
  check(`theory ${id} defined`, theory.some((a) => a.id === id));
for (const r of rooms.filter((r) => !r.corridor)) {
  const n = anomalies.filter((a) => a.room === r.id && a.kind === 'plain').length;
  check(`room ${r.id} has 3+ plain anomalies`, n >= 3, String(n));
}
check('night 1 defined', nights.some((n) => n.night === 1));
const n1 = nightConfig(1);
check('night 1 interval 25-35', n1.spawnMin === 25 && n1.spawnMax === 35);
check('night 1 max 3 at once', n1.maxActive === 3);
check('night 1 scripted trex-upright at 15s', n1.scripted[0].anomaly === 'trex-upright' && n1.scripted[0].at === 15);
for (const s of n1.scripted) check(`scripted ${s.anomaly} exists`, anomalyIds.has(s.anomaly));
check('NIGHT_SECONDS is 180', NIGHT_SECONDS === 180);
check('nights 2+ fall back', nightConfig(4).night === 4 && nightConfig(4).scripted.length === 0);
check(
  'night 1 stage seconds 45 / 20 / 15 / 8, plain 60',
  n1.absentAfter === 45 && n1.corridorAfter === 20 && n1.doorAfter === 15 && n1.failAfter === 8 && n1.plainMissAfter === 60,
);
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
function simulate(seed, { dt = 0.1, seconds = 180, config = n1, viewSeed = 7, fixEvery = 0 } = {}) {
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
  // first anomaly is trex-upright at 15s (player on CAM 1)
  const e = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 99 });
  let first = null;
  for (let t = 0.1; t < 60 && !first; t += 0.1) {
    const evs = e.update(t, 'triassic');
    if (evs.length) first = { t, id: evs[0].id };
  }
  check('first anomaly is trex-upright at 15s', first && first.id === 'trex-upright' && Math.abs(first.t - 15) < 0.11, JSON.stringify(first));

  // watching CAM 3 delays it until the player looks away, and nothing else comes first
  const e2 = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 99 });
  let first2 = null;
  for (let t = 0.1; t < 120 && !first2; t += 0.1) {
    const evs = e2.update(t, t < 50 ? 'cretaceous' : 'triassic');
    if (evs.length) first2 = { t, id: evs[0].id };
  }
  check('scripted anomaly waits while its room is watched', first2 && first2.id === 'trex-upright' && first2.t >= 50, JSON.stringify(first2));

  // interval 25-35 s between spawns
  const sim = simulate(7, { fixEvery: 5, viewSeed: 1 });
  const times = sim.log.map((l) => Number(l.split(':')[0]));
  const gaps = times.slice(1).map((v, i) => v - times[i]);
  check('spawn gaps are within 25-35s', gaps.length > 0 && gaps.every((g) => g >= 25 - 0.11 && g <= 35 + 0.11), gaps.map((g) => g.toFixed(1)).join(','));
}
{
  // report: right exhibit fixes, dark is fixed by any exhibit in the room
  const e = new AnomalyEngine({ rooms, anomalies, config: n1, seed: 1 });
  e.force('triassic-dark', 0);
  e.force('coelo-flip', 0);
  check('report fixes the exhibit anomaly first', e.report('triassic', 'coelophysis').id === 'coelo-flip');
  check('report on any exhibit fixes the dark room', e.report('triassic', 'eoraptor').id === 'triassic-dark');
  check('report without anomaly returns null', e.report('triassic', 'eoraptor') === null);
  check('force respects exhibit overlap', e.force('trex-upright', 0) && e.force('trex-shift', 0) === null);
}

// ---------- night rules ----------
section('night');
function makeNight(seed = 1, cfg = n1, nightSeconds = NIGHT_SECONDS) {
  return new Night({ number: cfg.night || 1, config: cfg, rooms, anomalies, seed, nightSeconds });
}
// Night 1 rules without spawns of its own (only forced anomalies), long night
const quiet = { ...n1, scripted: [], spawnMin: 1e6, spawnMax: 1e6 };
const quietNight = (seed = 1, cfg = quiet) => makeNight(seed, cfg, 1e5);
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
  // anomaly -> absent (45) -> corridor (+20) -> door (+15) -> failed (+8), never looking at CAM 6
  const night = quietNight(5);
  night.force('trex-upright');
  const evs = run(night, 200, 'triassic', fast).filter((e) => stageSteps.includes(e.type));
  const order = evs.map((e) => e.type).join('>');
  check(`stages in order (fast ${fast})`, order === stageSteps.join('>'), order);
  const at = Object.fromEntries(evs.map((e) => [e.type, e.t]));
  const want = { absent: 45, corridor: 65, door: 80, failed: 88 };
  for (const k of stageSteps)
    check(`${k} at ${want[k]}s (fast ${fast})`, at[k] !== undefined && Math.abs(at[k] - want[k]) < 0.3, String(at[k]));
  check(`failed by trex-upright (fast ${fast})`, night.state === 'failed' && night.breach && night.breach.id === 'trex-upright');
}
for (const fast of [1, 10]) {
  // a real night 1 left alone: trex-upright (15s) comes down and the night is lost at 15 + 88 s
  const night = makeNight(5);
  const evs = run(night, NIGHT_SECONDS, 'triassic', fast);
  const mine = evs.filter((e) => e.id === 'trex-upright' && ['spawn', 'absent', 'corridor', 'door', 'failed'].includes(e.type));
  check(`night 1 left alone: trex comes all the way (fast ${fast})`, mine.map((e) => e.type).join('>') === 'spawn>absent>corridor>door>failed', mine.map((e) => e.type).join('>'));
  check(`night 1 left alone: lost at ~103s (fast ${fast})`, night.state === 'failed' && Math.abs(night.t - 103) < 0.3, String(night.t));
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
  run(night, 66, 'triassic', fast);
  check(`in the corridor after 66s (fast ${fast})`, night.engine.stageOf('trex-upright') === 'corridor');
  const age = night.engine.threat().age;
  const seen = run(night, 120, 'corridor', fast);
  check(`watching CAM 6: no move for 120s (fast ${fast})`, night.engine.stageOf('trex-upright') === 'corridor' && night.state === 'playing' && seen.every((e) => e.type !== 'door'));
  check(`watching CAM 6: corridor time frozen (fast ${fast})`, Math.abs(night.engine.threat().age - age) < 1e-9);
  run(night, 15, 'triassic', fast);
  check(`looked away 15s -> at the door (fast ${fast})`, night.engine.stageOf('trex-upright') === 'door');
  run(night, 120, 'corridor', fast);
  check(`watching CAM 6: door time frozen (fast ${fast})`, night.state === 'playing' && night.engine.stageOf('trex-upright') === 'door');
  run(night, 8.3, 'triassic', fast);
  check(`looked away 8s at the door -> failed (fast ${fast})`, night.state === 'failed');
}
{
  // watching CAM 6 does not stop the other rooms; the step into the corridor waits until you look away
  const night = quietNight(6);
  night.force('trex-upright');
  run(night, 46, 'corridor');
  check('other rooms keep going while CAM 6 is watched', night.engine.stageOf('trex-upright') === 'absent');
  run(night, 60, 'corridor');
  check('does not appear in the corridor while CAM 6 is watched', night.engine.stageOf('trex-upright') === 'absent');
  run(night, 0.25, 'triassic');
  check('appears in the corridor once you look away', night.engine.stageOf('trex-upright') === 'corridor');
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
  run(night, stage === 'corridor' ? 66 : 81, 'triassic');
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
  run(night, 50, 'triassic');
  const r = night.report('cretaceous', 'trex');
  check('absent: reporting the pedestal does not bring it back', r === 'absent' && night.engine.stageOf('trex-upright') === 'absent', r);
  check('absent: no lock, not a false report', !night.locked && night.falseReports === 0);
  const night2 = quietNight(7);
  check('shadow report with nothing in the corridor -> none', night2.report('corridor', SHADOW) === 'none');
}
{
  // plain anomalies never leave; after 60 s they count as missed and fade
  let bad = [];
  for (const def of anomalies.filter((a) => a.kind === 'plain')) {
    const night = quietNight(9);
    night.force(def.id);
    const evs = run(night, 59.8, 'corridor');
    const before = night.engine.stageOf(def.id);
    evs.push(...run(night, 0.5, 'corridor'));
    if (evs.some((e) => ['absent', 'corridor', 'door', 'failed'].includes(e.type))) bad.push(`${def.id} came down`);
    if (before !== 'anomaly') bad.push(`${def.id} gone before 60s`);
    if (night.engine.isActive(def.id) || night.engine.missed !== 1) bad.push(`${def.id} not missed at 60s`);
  }
  check('plain: never absent, missed at 60s', bad.length === 0, bad.slice(0, 5).join(', '));
  const night = quietNight(9);
  night.force('coelo-flip');
  run(night, 80, 'triassic');
  check('plain: does not fade while its room is watched', night.engine.stageOf('coelo-flip') === 'anomaly');
  check('missed count includes faded ones', (() => {
    const n = quietNight(9);
    n.force('coelo-flip');
    n.force('trex-shift');
    run(n, 61, 'corridor');
    return n.missed === 2 && n.active.length === 0;
  })());
}
{
  // one at a time in the corridor
  const night = quietNight(11);
  night.force('trex-upright');
  night.force('diplo-sprawl');
  run(night, 70, 'preplab');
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
  run(night, 66, 'triassic');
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
  run(c, 46, 'cretaceous');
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
  check(`${def.id}: shadow / peek art`, shadowArtHtml(ex).includes('<svg') && peekArtHtml(ex).includes('<svg'));
  check(`${def.id}: shadow uses the old look`, threatLook(ex) === (ex.look.old || ex.look.now));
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
  // hint "CAM 3" 30 s after trex-upright if not fixed
  const night = makeNight(4);
  const dt = (1 / 60) * fast;
  let hintAt = null;
  let hintCam = null;
  let spawnAt = null;
  let hintWhileAbsent = false;
  while (night.t < 70 && night.state === 'playing') {
    for (const ev of night.update(dt, 'triassic')) {
      if (ev.type === 'spawn' && ev.id === 'trex-upright') spawnAt = night.t;
      if (ev.type === 'hint') {
        hintAt = night.t;
        hintCam = night.hint && night.hint.cam;
      }
    }
    if (night.engine.stageOf('trex-upright') === 'absent' && night.hint) hintWhileAbsent = true;
  }
  check(`hint CAM 3 30s after trex-upright (fast ${fast})`, spawnAt !== null && hintAt !== null && Math.abs(hintAt - spawnAt - 30) < 0.3 && hintCam === 3, `${spawnAt} ${hintAt}`);
  check(`hint goes away once trex leaves its pedestal (fast ${fast})`, !hintWhileAbsent && night.engine.stageOf('trex-upright') === 'absent');
}
{
  const night = makeNight(4);
  while (night.t < 16) night.update(0.1, 'triassic');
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
  runSound(night, d, 46, 'triassic');
  const drag = rec.calls.filter((c) => c.name === 'playDrag');
  check('absent -> playDrag once', drag.length === 1 && drag[0].args[0] === audio.panForRoom('cretaceous', rooms), String(drag.length));
  check('no footsteps before the corridor', !rec.names().includes('playFootstep'));
  runSound(night, d, 20, 'triassic'); // into the corridor at 65 s
  const stepsFar = rec.calls.filter((c) => c.name === 'playFootstep');
  check('corridor, CAM 6 not watched -> footsteps', stepsFar.length >= 1 && stepsFar.every((c) => c.args[0] === false), String(stepsFar.length));
  const before = stepsFar.length;
  runSound(night, d, 10, 'corridor');
  check('watching CAM 6 -> footsteps stop', rec.calls.filter((c) => c.name === 'playFootstep').length === before);
  runSound(night, d, 15, 'triassic'); // at the door
  const near = rec.calls.filter((c) => c.name === 'playFootstep' && c.args[0] === true).length;
  check('at the door -> nearer footsteps', near >= 1, String(near));
  const nearGaps = [];
  {
    // closer steps come more often
    const r2 = directed();
    const n2 = quietNight(5);
    n2.force('trex-upright');
    runSound(n2, r2.d, 65.5, 'triassic');
    const c0 = r2.rec.calls.filter((c) => c.name === 'playFootstep').length;
    runSound(n2, r2.d, 10, 'triassic');
    const far10 = r2.rec.calls.filter((c) => c.name === 'playFootstep').length - c0;
    runSound(n2, r2.d, 5, 'triassic');
    const c1 = r2.rec.calls.filter((c) => c.name === 'playFootstep').length;
    runSound(n2, r2.d, 6, 'triassic');
    const near6 = r2.rec.calls.filter((c) => c.name === 'playFootstep').length - c1;
    nearGaps.push(10 / far10, 6 / near6);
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

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
